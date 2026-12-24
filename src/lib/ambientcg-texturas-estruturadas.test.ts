import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-ambientcg-texturas-estruturadas-20261222.json";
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


it("conta uma família por material realmente contínuo, sem variantes de cor ou mapas", () => {
  expect(batch.items).toHaveLength(7);
  expect(new Set(batch.items.map(i => i.metadata.assetId)).size).toBe(7);
  expect(new Set(batch.items.map(i => i.metadata.originalArchiveSha256)).size).toBe(7);
  expect(batch.screeningRejected.Fabric080.edges.horizontal.razao).toBeGreaterThan(2.5);
  expect(batch.license).toBe("CC0-1.0");
});

for (const item of batch.items) {
  it("serve arquivos com origem e mapas verificáveis: " + item.slug, async () => {
    const meta = item.metadata;
    expect(await getAssetEntry(item.slug)).toMatchObject({
      origin: "external", author: meta.author, sourceUrl: meta.source, license: batch.license,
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
    expect([...files.keys()].sort()).toEqual(Object.keys(item.membersSha256).sort());
    for (const [name, hash] of Object.entries(item.membersSha256)) expect(sha(files.get(name)!)).toBe(hash);
    expect(JSON.parse(files.get("Maps.json")!.toString("utf8"))).toEqual(meta);
    expect(meta.textureSize).toEqual(meta.originalSize.map(n => n / 2));
    expect(meta.source).toBe("https://ambientcg.com/a/" + meta.assetId);
    expect(meta.maps["NormalGL.png"].original).toMatch(/_NormalGL\.jpg$/);
    expect(files.get("Color.jpg")!.subarray(0,2).toString("hex")).toBe("ffd8");
    for (const [name, map] of Object.entries(meta.maps)) {
      const data = files.get(name)!;
      expect(data.length).toBe(map.bytes);
      expect(sha(data)).toBe(map.sha256);
      if (!name.endsWith(".png")) continue;
      expect(data.subarray(0,8).toString("hex")).toBe("89504e470d0a1a0a");
      expect(data.toString("ascii",12,16)).toBe("IHDR");
      expect([data.readUInt32BE(16),data.readUInt32BE(20)]).toEqual(meta.textureSize);
      expect(data.readUInt8(25)).toBe(map.studioProperty === "NormalMap" ? 2 : 0);
    }
    const guide = files.get("ORIGEM-E-USO.md")!.toString();
    for (const ref of [meta.author,meta.source,meta.originalArchive,batch.licenseUrl,"StudsPerTile","não foram testadas"]) expect(guide).toContain(ref);
    const preview = await readFile("public" + item.preview);
    expect(sha(preview)).toBe(item.previewSha256);
    expect(preview.toString("ascii",8,12)).toBe("WEBP");
  });
}
