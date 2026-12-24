import {existsSync as legacyVaultExists} from "node:fs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it, vi } from "vitest";
import batch from "../../skills/external/curadoria-trilhas-composicao-mixagem-20261222.json";
import { getCatalogEntry, getCatalogFile } from "./catalog";
import { GET as archive } from "./server/api-route-handlers/v3/catalog/[kind]/[slug]/archive/route";
import { getVaultEntry } from "./resource-catalog";
import { mountPath } from "./doom-mounted-vaults";
import { archiveVantaFiles, getVantaFiles, readVantaFile } from "./vault-files";

vi.mock("next/cache", () => ({ unstable_cache: (callback: (...args: unknown[]) => unknown) => callback }));

const sha = (value: string | Buffer) => createHash("sha256").update(value).digest("hex");

it("separa arranjo, transição e parecer de licença sem criar três variações de um mesmo recurso", () => {
  expect(batch.profiles.map(p => p.kind)).toEqual(["skill", "skill", "agent"]);
  expect(new Set(batch.profiles.map(p => p.sourceUrl)).size).toBe(3);
  expect(batch.profiles.every(p => p.studioTested === false && p.comparison.nearest[0]!.score < 0.12)).toBe(true);
  for (const row of batch.profiles) {
    expect(row.sources.every(x => /^[a-f0-9]{64}$/.test(x.sha256))).toBe(true);
    expect(row.license).toBe("CC-BY-4.0");
  }
});

for (const row of batch.profiles) {
  it("entrega o Markdown e o arquivo próprio: " + row.slug, async () => {
    const kind = row.kind === "agent" ? "agent" : "skill";
    const file = kind === "agent" ? "AGENT.md" : "SKILL.md";
    expect((await getCatalogEntry(kind, row.slug))?.installCommands ?? []).toEqual([]);
    const content = (await getCatalogFile(kind, row.slug, file))?.content ?? "";
    expect(content.split("---")[1]).not.toMatch(/^(tools|hooks|commands|permissions|model):/m);
    for (const marker of row.markers) expect(content).toContain(marker);
    for (const [name, digest] of Object.entries(row.files)) {
      expect(sha((await getCatalogFile(kind, row.slug, name))?.content ?? "")).toBe(digest);
    }
    const r = await archive(new NextRequest("https://roforge.local/api/v3/catalog/" + kind + "/" + row.slug + "/archive"), { params: Promise.resolve({ kind, slug: row.slug }) });
    expect(r.status).toBe(200);
    expect(r.headers.get("content-type")).toBe("application/zip");
    expect(Buffer.from(await r.arrayBuffer()).subarray(0,4).toString("hex")).toBe("504b0304");
  });
}

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("o cofre tem ZIP independente e os sete textos também montam no Doom", async () => {
  const slug = "trilhas-roblox-composicao-ate-release";
  const v = await getVaultEntry(slug);
  expect(v).toMatchObject({ delivery: "local-markdown-v1", redistribution: "permitted", itemCount: 7, documentCount: 4 });
  const files = await getVantaFiles(slug);
  expect(files).toHaveLength(7);
  expect(files.every(f => f.kind === "text" && /\.(md|txt)$/.test(f.path))).toBe(true);
  const home = await readVantaFile(slug, "00 Start Here/Home.md");
  expect(home?.toString()).toContain("[[Mapa musical entre estados]]");
  const attached = await readVantaFile("doom", mountPath(slug, "00 Start Here/Home.md"));
  expect(attached?.toString()).toContain("[[" + mountPath(slug, ""));
  const zip = await archiveVantaFiles(slug, 1);
  expect(iZip(zip)).toBe("504b0304");
  expect(zip?.includes(Buffer.from(slug + "/LICENCA-CC-BY-4-0.txt"))).toBe(true);
  expect(await readVantaFile(slug, ".obsidian/plugins/audio/main.js")).toBeNull();
  const path = "24 Catalogo/Trilhas musicais - Composicao, mixagem e publicacao.md";
  const bytes = await readFile("vaults/doom/content/" + path);
  const idx = JSON.parse(await readFile("vaults/doom/index.json", "utf8")) as {path: string; size: number; kind: string}[];
  expect(idx.filter(row => row.path === path)).toEqual([{path, size: bytes.length, kind: "text"}]);
});

function iZip(data: Buffer | null) { return data?.subarray(0,4).toString("hex"); }
