import {existsSync as legacyVaultExists} from "node:fs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../skills/external/curadoria-creatordocs-audio-angular-rtl-roblox-20261222.json";
import { getCatalogEntry, getCatalogFile } from "./catalog";
import { GET as markdownRoute } from "./server/api-route-handlers/v3/catalog/agent/[slug]/file/route";
import { GET as archiveRoute } from "./server/api-route-handlers/v3/catalog/[kind]/[slug]/archive/route";

const sha = (text: string) => createHash("sha256").update(text).digest("hex");

const profiles = batch.catalogProfiles;

it("mantém duas definições para Roblox sob CC BY 4.0 e suas referências primárias", () => {
  expect(profiles).toHaveLength(2);
  expect(profiles.every(r => r.license === "CC-BY-4.0")).toBe(true);
  expect(profiles.every(r => r.lexicalDedup.legacyAgentFilesChecked >= 91)).toBe(true);
  expect(profiles.every(r => r.lexicalDedup.score < 0.05)).toBe(true);
  expect(new Set(profiles.map(r => r.sourceGitBlobSha1)).size).toBe(profiles.length);
  expect(new Set(profiles.map(r => r.sourceFragmentSha256)).size).toBe(profiles.length);
  expect(new Set(profiles.map((r) => r.slug)).size).toBe(profiles.length);
  expect(new Set(profiles.map((r) => r.reference.path)).size).toBe(profiles.length);
  expect(new Set(profiles.map((r) => r.files["AGENT.md"])).size).toBe(profiles.length);
});

for (const row of profiles) {
  it("entrega Markdown e ZIP editorialmente atribuídos: " + row.slug, async () => {
    const slug = row.slug;
    const entry = await getCatalogEntry("agent", slug);
    expect(entry?.sourceUrl).toBe(row.sourceUrl);
    expect(entry?.content).toContain(row.qualityMarker);
    for (const marker of row.markers) expect(entry?.content).toContain(marker);
    expect(entry?.installCommands ?? []).toHaveLength(0);
    expect(entry?.files?.map((f) => f.path).sort()).toEqual(["AGENT.md", "LICENSE.txt", "SOURCE.md"]);
    for (const [name, hash] of Object.entries(row.files)) {
      const item = await getCatalogFile("agent", slug, name);
      expect(sha(item?.content ?? "")).toBe(hash);
      if (name === "LICENSE.txt") expect(item?.content).toContain("Attribution 4.0 International");
      if (name === "SOURCE.md") {
        expect(item?.content).toContain(row.sourceSha256);
        expect(item?.content).toContain(row.sourceGitBlobSha1);
        expect(item?.content).toContain(row.sourceFragmentSha256);
        expect(item?.content).toContain(row.copyright);
      }
    }
    const url = "https://example.test/api/v3/catalog/agent/" + slug;
    const file = await markdownRoute(new NextRequest(url + "/file"), { params: Promise.resolve({ slug }) });
    expect(file.status).toBe(200);
    const txt = await file.text();
    expect(sha(txt)).toBe(row.files["AGENT.md"]);
    expect(txt.split("---")[1]).not.toMatch(/^(tools|hooks|command|permissions|model|sandbox_mode|disallowedTools):/m);
    expect(txt).not.toMatch(/mcp__|https?:\/\/|javascript:/i);
    const archive = await archiveRoute(new NextRequest(url + "/archive"), { params: Promise.resolve({ kind: "agent", slug }) });
    expect(archive.status).toBe(200);
    expect(archive.headers.get("content-type")).toContain("application/zip");
    const zip = Buffer.from(await archive.arrayBuffer());
    expect(zip.readUInt32LE(0)).toBe(0x04034b50);
    for (const path of Object.keys(row.files)) expect(zip.includes(Buffer.from(slug + "/" + path))).toBe(true);
  });
}

it("confere a interpolação angular e distingue a fórmula teórica da observação", () => {
  const s = batch.soundControls;
  const [p0, p1] = s.curve;
  const fraction = (s.sample - p0.angle) / (p1.angle - p0.angle);
  const angleFactor = p0.gain + fraction * (p1.gain - p0.gain);
  expect(angleFactor).toBeCloseTo(s.interpolated);
  expect(angleFactor * s.otherDistanceFactor * s.otherListenerAngleFactor).toBeCloseTo(s.exampleCombined);
  expect(s.observedInStudio).toBe(false);
});

it("preserva o código nos dois exemplos lógicos sem prometer a ordem visual", () => {
  const s = batch.textControls;
  expect(s.syntheticArabic).toContain("(" + s.code + ")");
  expect(s.syntheticHebrew).toContain("(" + s.code + ")");
  expect(s.clock).toMatch(/^\d{2}:\d{2}$/);
  expect(s.variants).toEqual(["base", "text-direction-only", "alignment-only", "independent-labels"]);
  expect(s.nativeReadingReview).toBe("pending");
});

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("mantém a nota ativa no Doom sem contar nem empacotar a evidência upstream", async () => {
  const path = "24 Catalogo/Creator Hub - Audio angular e texto bidirecional.md";
  const body = await readFile("vaults/doom/content/" + path);
  const index = JSON.parse(await readFile("vaults/doom/index.json", "utf8")) as Array<{ path: string; size: number; kind: string }>;
  expect(index.filter((row) => row.path === path)).toEqual([{ path, size: body.length, kind: "text" }]);
  for (const item of profiles) expect(body.toString("utf8")).toContain("/catalogo/agent/" + item.slug);
});
