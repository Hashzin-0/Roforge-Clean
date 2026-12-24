import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-oga-tiles-oficina-alvenaria-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";
const sha = (x: Buffer) => createHash("sha256").update(x).digest("hex");

function unzip(z: Buffer) {
  const m = new Map<string, Buffer>();
  let off = 0;
  while (z.readUInt32LE(off) === 0x04034b50) {
    expect(z.readUInt16LE(off + 6)).toBe(0);
    expect(z.readUInt16LE(off + 8)).toBe(8);
    const comp = z.readUInt32LE(off + 18);
    const size = z.readUInt32LE(off + 22);
    const len = z.readUInt16LE(off + 26);
    const start = off + 30 + len + z.readUInt16LE(off + 28);
    const name = z.toString("ascii", off + 30, off + 30 + len);
    expect(m.has(name)).toBe(false);
    expect(name).toMatch(/^[a-zA-Z0-9_.-]+$/);
    const data = inflateRawSync(z.subarray(start, start + comp), { maxOutputLength: size });
    expect(data).toHaveLength(size);
    m.set(name, data);
    off = start + comp;
  }
  expect(z.readUInt32LE(off)).toBe(0x02014b50);
  return m;
}


it("conta uma família por desenho, sem mapas, filtros de cor e prévias", () => {
  expect(batch.items).toHaveLength(5);
  expect(new Set(batch.items.map(i => i.sourceSHA256)).size).toBe(5);
  expect(new Set(batch.items.map(i => i.sourcePage)).size).toBe(5);
  expect(batch.catalogFamiliesCompared).toBeGreaterThanOrEqual(300);
  expect(batch.accessiblePreviewsCompared).toBeGreaterThan(10);
  expect(batch.license).toBe("CC0-1.0");
});

for (const item of batch.items) {
  it("serve o original completo com crédito e sem emulação de PBR: " + item.slug, async () => {
    expect(await getAssetEntry(item.slug)).toMatchObject({
      origin: "external", author: item.author, sourceUrl: item.sourcePage, license: batch.license,
      categories: ["materials"], downloadUrl: item.download, previewUrl: item.preview
    });
    const req = new NextRequest("https://roforge.local/api/v3.5/assets/" + item.slug + "/download");
    const response = await assetDownload(req, item.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    const body = Buffer.from(await response.arrayBuffer());
    expect(body.length).toBe(item.zipBytes);
    expect(sha(body)).toBe(item.zipSha256);
    const files = unzip(body);
    expect([...files.keys()].sort()).toEqual(["CC0-1.0.txt","Color.png","ORIGEM-E-USO.md"]);
    const png = files.get("Color.png")!;
    expect([png.length, sha(png)]).toEqual([item.sourceBytes, item.sourceSHA256]);
    expect(png.subarray(0,8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(png.toString("ascii",12,16)).toBe("IHDR");
    expect(png.toString("ascii",png.length-8,png.length-4)).toBe("IEND");
    expect([png.readUInt32BE(16),png.readUInt32BE(20)]).toEqual([item.width,item.height]);
    expect(files.get("CC0-1.0.txt")!.toString()).toContain("CC0 1.0 Universal");
    const guide = files.get("ORIGEM-E-USO.md")!.toString();
    for (const ref of [item.author,item.sourcePage,item.sourceFile,batch.legal,item.sourceSHA256,"StudsPerTileU","sem playtest"]) expect(guide).toContain(ref);
    const preview = await readFile("public"+item.preview);
    expect(sha(preview)).toBe(item.previewSha256);
    expect(preview.toString("ascii",8,12)).toBe("WEBP");
  });
}
