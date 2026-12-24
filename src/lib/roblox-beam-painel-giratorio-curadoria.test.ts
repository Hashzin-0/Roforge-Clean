import {existsSync as legacyVaultExists} from "node:fs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../docs/curadoria-roblox-beam-painel-giratorio-20261222.json";
import { getCatalogEntry } from "./catalog";
import { GET as getMarkdown } from "./server/api-route-handlers/v3/catalog/skill/[slug]/file/route";
import { GET as getArchive } from "./server/api-route-handlers/v3/catalog/[kind]/[slug]/archive/route";

const hash = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
const members = ["LICENSE.txt", "SKILL.md", "SOURCE.md", "manifest.json", "references/curated-references.json"] as const;
const note = "24 Catalogo/Roblox Studio - Curva Beam em painel giratorio.md";
const item = batch.items[0];

it("preserva uma autoria própria com fontes oficiais que não são redistribuídas", () => {
  expect(batch.ownSkillAdditions).toBe(1);
  expect(batch.productionCatalogChange).toBe(0);
  expect(batch.otherKindChanges).toBe(0);
  expect(batch.items).toHaveLength(1);
  expect(item.excludedOverlap).toHaveLength(4);
  expect(item.validation).toContain("no Studio runtime or visual review");
  expect(batch.creatorDocsRevision).toMatch(/^[0-9a-f]{40}$/);
  for (const ref of Object.values(batch.sources)) {
    expect(ref.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(ref.delivery).toBe("reference-only");
    expect(ref.bytes).toBeGreaterThan(0);
  }
});

it("confere os pontos e a metade da Bézier em três controles analíticos de WorldAxis", () => {
  expect(batch.controls.map((c) => c.case)).toEqual(["standard", "wrong-end-axis", "rotated-z"]);
  for (const c of batch.controls) {
    const p1 = c.start.map((x, i) => x + c.startX[i] * c.curve[0]);
    const p2 = c.end.map((x, i) => x - c.endX[i] * c.curve[1]);
    const mid = c.start.map((x, i) => (x + 3 * p1[i] + 3 * p2[i] + c.end[i]) / 8);
    expect(p1, c.case).toEqual(c.expectedP1);
    expect(p2, c.case).toEqual(c.expectedP2);
    expect(mid, c.case).toEqual(c.expectedMid);
  }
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
  expect(entry?.references).toHaveLength(3);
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
