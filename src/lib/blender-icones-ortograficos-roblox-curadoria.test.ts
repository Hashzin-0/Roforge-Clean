import {existsSync as legacyVaultExists} from "node:fs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../docs/curadoria-blender-icones-ortograficos-roblox-20261222.json";
import { getCatalogEntry } from "./catalog";
import { GET as getMarkdown } from "./server/api-route-handlers/v3/catalog/skill/[slug]/file/route";
import { GET as getArchive } from "./server/api-route-handlers/v3/catalog/[kind]/[slug]/archive/route";

const hash = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
const members = ["LICENSE.txt", "SKILL.md", "SOURCE.md", "manifest.json", "references/curated-references.json"] as const;
const note = "24 Catalogo/Autoria Roblox - Icones ortograficos de inventario.md";
const item = batch.items[0];

it("preserva uma autoria própria com fontes oficiais que não são redistribuídas", () => {
  expect(batch.ownSkillAdditions).toBe(1);
  expect(batch.productionCatalogChange).toBe(0);
  expect(batch.otherKindChanges).toBe(0);
  expect(batch.items).toHaveLength(1);
  expect(item.unrelatedExisting).toHaveLength(4);
  expect(item.validation).toContain("no Blender or Roblox Studio run");
  expect(batch.creatorDocsRevision).toMatch(/^[0-9a-f]{40}$/);
  for (const ref of Object.values(batch.sources)) {
    expect(ref.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(ref.delivery).toBe("reference-only");
    expect(ref.bytes).toBeGreaterThan(0);
  }
});

it("valida margens, tamanho óptico e Fit em controles analíticos sem fingir render", () => {
  const d = batch.designControls;
  expect(d.alphaCutoff).toBe(16);
  for (const { name, bounds: [l, t, r, b], passes } of d.boxes) {
    const margin = Math.min(l, t, d.canvasPx - r, d.canvasPx - b);
    const span = Math.max(r - l, b - t);
    expect(margin >= d.minMarginPx && span >= d.spanMin && span <= d.spanMax, name).toBe(passes);
  }
  for (const { slot: [w, h], expected } of d.fitCases) {
    const scale = Math.min(w / d.canvasPx, h / d.canvasPx);
    expect([d.canvasPx * scale, d.canvasPx * scale]).toEqual(expected);
  }
  expect(d.controlSlotPx.map((px) => (d.minMarginPx / d.canvasPx) * px)).toEqual([4.5, 9]);
});

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("Doom resolve a nota ativa e o link para a skill exata", async () => {
  const bytes = await readFile("vaults/doom/content/" + note);
  const index = JSON.parse(await readFile("vaults/doom/index.json", "utf8")) as Array<{ path: string; kind: string; size: number }>;
  expect(index.filter((entry) => entry.path === note)).toEqual([{ path: note, size: bytes.length, kind: "text" }]);
  expect(bytes.toString("utf8")).toContain("/catalogo/skill/" + item.slug);
});

it("entrega o pacote e Markdown oficiais do Roforge sem conteúdo executável", async () => {
  const folder = "skills/" + item.slug + "/";
  const markdown = await readFile(folder + "SKILL.md", "utf8");
  const entry = await getCatalogEntry("skill", item.slug);
  expect(entry?.origin).toBe("own");
  expect(entry?.author).toBe("Roforge");
  expect(entry?.content).toBe(markdown);
  expect(entry?.references).toHaveLength(2);
  expect(entry?.showcaseResults).toEqual([]);
  expect(entry?.files?.map((file) => file.path).sort()).toEqual([...members].sort());
  for (const name of item.apis) expect(markdown).toContain(name);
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
