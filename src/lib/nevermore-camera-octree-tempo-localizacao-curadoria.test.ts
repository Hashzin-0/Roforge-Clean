import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../skills/external/curadoria-nevermore-camera-octree-tempo-localizacao-20261222.json";
import { getCatalogEntry } from "./catalog";
import { GET as getMarkdown } from "./server/api-route-handlers/v3/catalog/skill/[slug]/file/route";
import { GET as getArchive } from "./server/api-route-handlers/v3/catalog/[kind]/[slug]/archive/route";

const digest = (b: Buffer) => createHash("sha256").update(b).digest("hex");
const markers = ["GetCameraBelow", "RadiusSearch", "GetSyncedClock", "ObserveFormatByKey"];

it("mantém quatro procedimentos Nevermore com fontes fixadas e escopos distintos", () => {
  expect(batch.items).toHaveLength(4);
  expect(new Set(batch.items.map((i) => i.slug)).size).toBe(4);
  expect(new Set(batch.items.map((i) => i.filesSha256["SKILL.md"])).size).toBe(4);
  expect(batch.license).toBe("MIT");
  expect(batch.items.some((item) => item.supplementalLanguages.includes("zh-CN"))).toBe(true);
  expect(batch.sourceLanguage).toBe("en");
  expect(batch.adaptationLanguage).toBe("pt-BR");
  expect(batch.sourceFiles["LICENSE.md"].sha256).toMatch(/^[a-f0-9]{64}$/);
});

for (const [i, row] of batch.items.entries()) {
  it("entrega Markdown, origem e licença íntegros: " + row.slug, async () => {
    const names = ["LICENSE.txt", "SKILL.md", "SOURCE.md"] as const;
    const folder = "skills/external/roblox-production/" + row.slug + "/";
    const md = await readFile(folder + "SKILL.md", "utf8");
    expect(md).toContain(markers[i]);
    expect(md).toContain("name: " + row.slug);
    const entry = await getCatalogEntry("skill", row.slug);
    expect(entry?.content).toBe(md);
    expect(entry?.category).toBe("Sistemas Roblox");
    expect(entry?.sourceUrl).toBe(batch.sourceRepository + "/blob/" + batch.sourceCommit + "/" + row.sourcePaths[0]);
    expect(entry?.files?.map((file) => file.path).sort()).toEqual([...names].sort());
    const url = "https://localhost/api/v3/catalog/skill/" + row.slug;
    const res = await getMarkdown(new NextRequest(url + "/file"), { params: Promise.resolve({ slug: row.slug }) });
    expect(res.status).toBe(200);
    expect(await res.text()).toBe(md);
    const zip = await getArchive(new NextRequest(url + "/archive"), { params: Promise.resolve({ kind: "skill", slug: row.slug }) });
    expect(zip.status).toBe(200);
    expect(zip.headers.get("content-type")).toContain("application/zip");
    const buf = Buffer.from(await zip.arrayBuffer());
    let offset = 0;
    const hashes: Record<string, string> = {};
    while (buf.readUInt32LE(offset) === 0x04034b50) {
      expect(buf.readUInt16LE(offset + 8)).toBe(0);
      const length = buf.readUInt32LE(offset + 18);
      const startName = offset + 30;
      const endName = startName + buf.readUInt16LE(offset + 26);
      const name = buf.toString("utf8", startName, endName);
      expect(name.startsWith(row.slug + "/")).toBe(true);
      const shortName = name.slice(row.slug.length + 1);
      expect(Object.hasOwn(hashes, shortName)).toBe(false);
      const start = endName + buf.readUInt16LE(offset + 28);
      offset = start + length;
      expect(offset).toBeLessThanOrEqual(buf.length - 4);
      hashes[shortName] = digest(buf.subarray(start, offset));
    }
    expect(buf.readUInt32LE(offset)).toBe(0x02014b50);
    expect(hashes).toEqual(row.filesSha256);
    for (const name of names) {
      expect(digest(await readFile(folder + name))).toBe(row.filesSha256[name]);
    }
    expect(row.filesSha256["LICENSE.txt"]).toBe(batch.sourceFiles["LICENSE.md"].sha256);
  });
}
