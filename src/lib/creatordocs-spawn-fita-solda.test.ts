import {existsSync as legacyVaultExists} from "node:fs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../skills/external/curadoria-creatordocs-spawn-fita-solda-20261222.json";
import { getCatalogEntry, getCatalogFile } from "./catalog";
import { GET as markdownRoute } from "./server/api-route-handlers/v3/catalog/agent/[slug]/file/route";
import { GET as archiveRoute } from "./server/api-route-handlers/v3/catalog/[kind]/[slug]/archive/route";

const sha = (text: string) => createHash("sha256").update(text).digest("hex");
const profiles = batch.catalogProfiles;

it("registra apenas três escopos documentais independentes, com origem revisada e hash pinado", () => {
  expect(profiles).toHaveLength(3);
  expect(new Set(profiles.map((row) => row.slug)).size).toBe(3);
  expect(new Set(profiles.map((row) => row.sourceUrl)).size).toBe(3);
  expect(new Set(profiles.map((row) => row.files["AGENT.md"])).size).toBe(3);
  for (const row of profiles) {
    expect(row.license).toBe("CC-BY-4.0");
    expect(row.embeddedTools).toBe(false);
    expect(row.runtimeInStudio).toBe(false);
    expect(Object.keys(row.differentFrom)).toHaveLength(3);
    expect(row.lexicalDedup.inventoryAgentsChecked).toBeGreaterThanOrEqual(99);
    expect(row.lexicalDedup.nearest[0]?.score).toBeLessThan(0.04);
    expect(row.reference.sourceUrl).toBe(row.sourceUrl);
    expect(row.sourceUrl).toContain(row.sourceRevision);
    expect(row.reference.blobSha1).toMatch(/^[0-9a-f]{40}$/);
  }
});

for (const row of profiles) {
  it("entrega Markdown e ZIP licenciados sem configuração executável: " + row.slug, async () => {
    const { slug } = row;
    const entry = await getCatalogEntry("agent", slug);
    expect(entry?.sourceUrl).toBe(row.sourceUrl);
    expect(entry?.installCommands ?? []).toHaveLength(0);
    expect(entry?.files?.map((file) => file.path).sort()).toEqual(["AGENT.md", "LICENSE.txt", "SOURCE.md"]);
    for (const [name, hash] of Object.entries(row.files)) {
      const item = await getCatalogFile("agent", slug, name);
      expect(sha(item?.content ?? "")).toBe(hash);
      if (name === "LICENSE.txt") {
        expect(item?.content).toContain("Attribution 4.0 International");
        expect(sha(item?.content ?? "")).toBe(row.licenseSha256);
      }
      if (name === "SOURCE.md") {
        for (const ref of row.references) {
          expect(item?.content).toContain(ref.sourceUrl);
          expect(item?.content).toContain(ref.fragmentSha256);
        }
      }
    }
    const url = "https://example.test/api/v3/catalog/agent/" + slug;
    const file = await markdownRoute(new NextRequest(url + "/file"), { params: Promise.resolve({ slug }) });
    expect(file.status).toBe(200);
    const text = await file.text();
    expect(sha(text)).toBe(row.files["AGENT.md"]);
    for (const marker of row.markers) expect(text).toContain(marker);
    expect(text.split("---")[1]).not.toMatch(/^(tools|hooks|command|permissions|model|sandbox_mode):/m);
    expect(text).not.toMatch(/mcp__|https?:\/\/|javascript:|<script/i);
    const archive = await archiveRoute(new NextRequest(url + "/archive"), {
      params: Promise.resolve({ kind: "agent", slug }),
    });
    expect(archive.status).toBe(200);
    expect(archive.headers.get("content-type")).toContain("application/zip");
    const zip = Buffer.from(await archive.arrayBuffer());
    expect(zip.readUInt32LE(0)).toBe(0x04034b50);
    for (const name of Object.keys(row.files)) expect(zip.includes(Buffer.from(slug + "/" + name))).toBe(true);
  });
}

it("confere as referências numéricas editoriais, não as representa como teste no Studio", async () => {
  const spots = [{ id: "A", enabled: true, team: null }, { id: "B", enabled: true, team: "azul" },
    { id: "C", enabled: true, team: "verde" }, { id: "D", enabled: false, team: "verde" }];
  const eligible = (team: string) => spots.filter(p => p.enabled && (p.team === null || p.team === team)).map(p => p.id);
  expect(eligible("verde")).toEqual(["A", "C"]);
  expect(eligible("azul")).toEqual(["A", "B"]);
  expect([0.12, 0.18].every(n => n < 0.25)).toBe(true);
  expect([0.30, 0.18].every(n => n < 0.25)).toBe(false);
  expect([12-10, 12-14, 16-14]).toEqual([2, -2, 2]);
  for (const row of profiles) {
    const md = await getCatalogFile("agent", row.slug, "AGENT.md");
    for (const mark of row.markers) expect(md?.content).toContain(mark);
  }
});

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("liga a nota às três definições e não embute o upstream no Doom", async () => {
  const path = "24 Catalogo/Creator Hub - Renascimento por equipe fita e aderecos soldados.md";
  const body = await readFile("vaults/doom/content/" + path);
  const index = JSON.parse(await readFile("vaults/doom/index.json", "utf8")) as Array<{
    path: string;
    size: number;
    kind: string;
  }>;
  expect(index.filter((row) => row.path === path)).toEqual([{ path, size: body.length, kind: "text" }]);
  for (const item of profiles) expect(body.toString("utf8")).toContain("/catalogo/agent/" + item.slug);
});
