import {existsSync as legacyVaultExists} from "node:fs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../docs/curadoria-figma-contorno-blender-normais-roblox-20261222.json";
import { getCatalogEntry } from "./catalog";
import { GET as getMarkdown } from "./server/api-route-handlers/v3/catalog/skill/[slug]/file/route";
import { GET as getArchive } from "./server/api-route-handlers/v3/catalog/[kind]/[slug]/archive/route";

const hash = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
const members = ["LICENSE.txt", "SKILL.md", "SOURCE.md", "manifest.json", "references/curated-references.json"] as const;
const note = "24 Catalogo/Autoria Roblox - Contorno Figma e normais Blender.md";

it("registra somente duas autorias originais, fontes não distribuídas e aceite Studio não realizado", () => {
  expect(batch.ownSkillAdditions).toBe(2);
  expect(batch.productionCatalogChange).toBe(0);
  expect(batch.otherKindChanges).toBe(0);
  expect(new Set(batch.items.map((row) => row.goal)).size).toBe(2);
  expect(new Set(batch.items.map((row) => row.filesSha256["SKILL.md"])).size).toBe(2);
  expect(batch.creatorDocsRevision).toMatch(/^[0-9a-f]{40}$/);
  for (const source of Object.values(batch.sources)) {
    expect(source.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(source.delivery).toBe("reference-only");
  }
  for (const item of batch.items) {
    expect(item.validation).toContain("no Studio");
    expect(item.excludedOverlap.length).toBeGreaterThan(1);
  }
});

it("confere espessura pelo menor eixo e conversão de opacidade sem simular render", () => {
  const s = batch.controls;
  expect(s.referenceWeight / Math.min(...s.reference)).toBe(s.factor);
  for (const { canvas, width } of s.cases) expect(Math.min(...canvas) * s.factor).toBeCloseTo(width);
  expect(s.alpha.map((a) => 1 - a)).toEqual(s.transparency);
  expect(s.flatRGB).toEqual([127, 127, 255]);
  expect(s.studioOutcome).toBe("pending");
});

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("avisa a correção de OpenGL +Y sem reescrever os seis originais", async () => {
  expect(batch.legacyCorrection.convention).toBe("OpenGL +Y");
  expect(batch.legacyCorrection.legacyFilesUnchanged).toHaveLength(6);
  for (const row of batch.legacyCorrection.legacyFilesUnchanged) {
    expect(hash(await readFile(row.path))).toBe(row.sha256);
  }
  const bytes = await readFile("vaults/doom/content/" + note, "utf8");
  expect(bytes).toContain("DirectX −Y");
  expect(bytes).toContain("não aplique a recomendação legada");
});

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("Doom encontra a nota ativa pelo índice e referencia as duas skills", async () => {
  const bytes = await readFile("vaults/doom/content/" + note);
  const index = JSON.parse(await readFile("vaults/doom/index.json", "utf8")) as Array<{ path: string; kind: string; size: number }>;
  expect(index.filter((entry) => entry.path === note)).toEqual([{ path: note, size: bytes.length, kind: "text" }]);
  for (const item of batch.items) expect(bytes.toString("utf8")).toContain("/catalogo/skill/" + item.slug);
});

for (const item of batch.items) {
  it("entrega os bytes do Markdown e pacote próprio: " + item.slug, async () => {
    const folder = "skills/" + item.slug + "/";
    const markdown = await readFile(folder + "SKILL.md", "utf8");
    const entry = await getCatalogEntry("skill", item.slug);
    expect(entry?.origin).toBe("own");
    expect(entry?.author).toBe("Roforge");
    expect(entry?.content).toBe(markdown);
    expect(entry?.references?.length).toBe(2);
    expect(entry?.showcaseResults).toEqual([]);
    expect(entry?.files?.map((file) => file.path).sort()).toEqual([...members].sort());
    expect(markdown).toContain("name: " + item.slug);
    for (const name of item.api) expect(markdown).toContain(name);
    expect(markdown).not.toMatch(/^\s*```/m);
    const base = "https://localhost/api/v3/catalog/skill/" + item.slug;
    const res = await getMarkdown(new NextRequest(base + "/file"), { params: Promise.resolve({ slug: item.slug }) });
    expect(res.status).toBe(200);
    expect(await res.text()).toBe(markdown);
    const zip = await getArchive(new NextRequest(base + "/archive"), { params: Promise.resolve({ kind: "skill", slug: item.slug }) });
    expect(zip.status).toBe(200);
    expect(zip.headers.get("content-type")).toContain("application/zip");
    const b = Buffer.from(await zip.arrayBuffer());
    const seen: Record<string, string> = {};
    let offset = 0;
    while (offset + 30 <= b.length && b.readUInt32LE(offset) === 0x04034b50) {
      expect(b.readUInt16LE(offset + 8)).toBe(0);
      const size = b.readUInt32LE(offset + 18);
      const startName = offset + 30;
      const endName = startName + b.readUInt16LE(offset + 26);
      const entryName = b.toString("utf8", startName, endName);
      expect(entryName.startsWith(item.slug + "/")).toBe(true);
      const shortName = entryName.slice(item.slug.length + 1);
      expect(Object.hasOwn(seen, shortName)).toBe(false);
      const start = endName + b.readUInt16LE(offset + 28);
      offset = start + size;
      expect(offset).toBeLessThanOrEqual(b.length - 4);
      seen[shortName] = hash(b.subarray(start, offset));
    }
    expect(b.readUInt32LE(offset)).toBe(0x02014b50);
    expect(seen).toEqual(item.filesSha256);
    for (const name of members) expect(hash(await readFile(folder + name))).toBe(item.filesSha256[name]);
    expect(await readFile(folder + "LICENSE.txt", "utf8")).toBe(await readFile("LICENSE", "utf8"));
  });
}
