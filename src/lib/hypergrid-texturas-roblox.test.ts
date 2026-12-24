import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-hypergrid-texturas-fotograficas-20261222.json";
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

function jpegDimensions(buf: Buffer) {
  expect(buf.readUInt16BE(0)).toBe(0xffd8);
  expect(buf.readUInt16BE(buf.length - 2)).toBe(0xffd9);
  let offset = 2;
  while (offset < buf.length - 8) {
    expect(buf[offset++]).toBe(0xff);
    while (buf[offset] === 0xff) offset++;
    const marker = buf[offset++]!;
    if (marker === 0xda || marker === 0xd9) break;
    const size = buf.readUInt16BE(offset);
    expect(size).toBeGreaterThanOrEqual(2);
    if (marker === 0xc0 || marker === 0xc2) {
      return [buf.readUInt16BE(offset + 5), buf.readUInt16BE(offset + 3), buf[offset + 7]];
    }
    offset += size;
  }
  throw new Error("Cabeçalho JPEG sem dimensão válida");
}

it("conta as superfícies e não suas resoluções, fotos, mapas ou variantes", () => {
  expect(batch.items.map(i => i.slug).sort()).toEqual(["hypergrid-foto-fiada-tijolos-com-embasamento", "hypergrid-foto-tarta-classico-grade-composta"]);
  expect(batch.decodedOriginSamples).toBe(16);
  expect(batch.catalogMaterialFamiliesCompared).toBeGreaterThanOrEqual(298);
  expect(batch.accessiblePreviewsCompared).toBeGreaterThan(30);
  expect(new Set(batch.items.map(i => i.sourceSHA256)).size).toBe(2);
  expect(batch.legal).toBe("https://creativecommons.org/publicdomain/zero/1.0/");
});

for (const item of batch.items) {
  it("entrega o JPEG original com crédito e declaração verificáveis: " + item.slug, async () => {
    const found = await getAssetEntry(item.slug);
    expect(found).toMatchObject({categories:["materials"],origin:"external",license:"CC0-1.0",author:item.author,sourceUrl:item.sourceUrl,previewUrl:item.preview,downloadUrl:item.download});
    const req = new NextRequest("https://roforge.local/api/v3.5/assets/" + item.slug + "/download");
    const res = await assetDownload(req, item.slug);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/zip");
    const body = Buffer.from(await res.arrayBuffer());
    expect(body).toHaveLength(item.zipBytes);
    expect(sha(body)).toBe(item.zipSha256);
    const files = unzip(body);
    expect([...files.keys()].sort()).toEqual(["CC0-1.0.txt","Color.jpg","ORIGEM-E-USO.md"]);
    const photo = files.get("Color.jpg")!;
    expect(photo).toHaveLength(item.sourceBytes);
    expect(sha(photo)).toBe(item.sourceSHA256);
    expect(jpegDimensions(photo)).toEqual([512,512,3]);
    const guide = files.get("ORIGEM-E-USO.md")!.toString("utf8");
    for (const ref of [item.sourceUrl,item.sourceDownload,item.licenseEvidence,batch.legal,"Maria Korolov","StudsPerTileU"]) expect(guide).toContain(ref);
    expect(files.get("CC0-1.0.txt")!.toString("utf8")).toContain("CC0 1.0 Universal");
    const preview = await readFile("public" + item.preview);
    expect(sha(preview)).toBe(item.previewSha256);
    expect(preview.toString("ascii",8,12)).toBe("WEBP");
  });
}
