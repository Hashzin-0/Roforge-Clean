import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../skills/external/curadoria-portes-godot-roblox-20261222.json";
import { getCatalogEntry } from "./catalog";
import { GET as getMarkdown } from "./server/api-route-handlers/v3/catalog/skill/[slug]/file/route";
import { GET as getArchive } from "./server/api-route-handlers/v3/catalog/[kind]/[slug]/archive/route";

const digest = (b: Buffer) => createHash("sha256").update(b).digest("hex");
const names = ["LICENSE.txt", "SKILL.md", "SOURCE.md"] as const;

it("mantém quatro guias de foco e entrada Roblox distintos, com atribuição e fontes verificadas", () => {
  expect(batch.items).toHaveLength(5);
  expect(new Set(batch.items.map((item) => item.sourceUrl)).size).toBe(5);
  expect(new Set(batch.items.map((item) => item.filesSha256["SKILL.md"])).size).toBe(5);
  expect(batch.baseline).toMatch(/^[a-f0-9]{40}$/);
  expect(new Set(batch.items.map((item) => item.license))).toEqual(new Set(["MIT", "CC-BY-3.0"]));
  expect(batch.review).toHaveLength(11);
  expect(batch.netActive).toBe(-5);
});

for (const row of batch.items) {
  it("entrega arquivo e ZIP com os mesmos bytes: " + row.slug, async () => {
    const folder = "skills/external/roblox-production/" + row.slug + "/";
    const markdown = await readFile(folder + "SKILL.md", "utf8");
    const entry = await getCatalogEntry("skill", row.slug);
    expect(entry?.content).toBe(markdown);
    expect(entry?.category).toBe("Técnicas Roblox Studio");
    expect(entry?.sourceUrl).toBe(row.sourceUrl);
    expect(entry?.files?.map((file) => file.path).sort()).toEqual([...names].sort());
    expect(markdown).toContain(row.marker);
    expect(markdown).toContain("name: " + row.slug);
    const base = "https://localhost/api/v3/catalog/skill/" + row.slug;
    const res = await getMarkdown(new NextRequest(base + "/file"), { params: Promise.resolve({ slug: row.slug }) });
    expect(res.status).toBe(200);
    expect(await res.text()).toBe(markdown);
    const zip = await getArchive(new NextRequest(base + "/archive"), { params: Promise.resolve({ kind: "skill", slug: row.slug }) });
    expect(zip.status).toBe(200);
    expect(zip.headers.get("content-type")).toContain("application/zip");
    const b = Buffer.from(await zip.arrayBuffer());
    const found: Record<string, string> = {};
    let offset = 0;
    while (offset + 30 <= b.length && b.readUInt32LE(offset) === 0x04034b50) {
      expect(b.readUInt16LE(offset + 8)).toBe(0);
      const size = b.readUInt32LE(offset + 18);
      const startName = offset + 30;
      const endName = startName + b.readUInt16LE(offset + 26);
      const name = b.toString("utf8", startName, endName);
      expect(name.startsWith(row.slug + "/")).toBe(true);
      const short = name.slice(row.slug.length + 1);
      expect(Object.hasOwn(found, short)).toBe(false);
      const start = endName + b.readUInt16LE(offset + 28);
      offset = start + size;
      expect(offset).toBeLessThanOrEqual(b.length - 4);
      found[short] = digest(b.subarray(start, offset));
    }
    expect(b.readUInt32LE(offset)).toBe(0x02014b50);
    expect(found).toEqual(row.filesSha256);
    for (const name of names) expect(digest(await readFile(folder + name))).toBe(row.filesSha256[name]);
    expect(entry?.note).toContain(row.license);
    expect(row.nativeEvidence.length).toBeGreaterThan(1);
  });
}


it("não anuncia as dez fichas deslistadas e mantém o histórico original", async () => {
  const retired = batch.review.filter((i) => i.state !== "kept-engine-agnostic");
  expect(retired).toHaveLength(10);
  for (const row of retired) {
    const slug = row.original.slug;
    expect(await getCatalogEntry("skill", slug)).toBeNull();
    const folder = "skills/external/roblox-production/" + slug + "/";
    expect((await readFile(folder + "SKILL.md")).length).toBeGreaterThan(0);
    expect((await readFile(folder + "LICENSE.txt")).length).toBeGreaterThan(0);
  }
  const kept = await getCatalogEntry("skill", "pbzona-game-balance");
  expect(kept?.category).toBe("Design de jogos · agnóstico");
  expect(kept?.content).toBe(await readFile("skills/external/roblox-production/pbzona-game-balance/SKILL.md", "utf8"));
});
