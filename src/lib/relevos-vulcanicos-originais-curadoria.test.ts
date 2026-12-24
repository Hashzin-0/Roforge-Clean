import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { it, expect } from "vitest";
import inventory from "../../assets/curadoria-relevos-vulcanicos-originais-20261222.json";
const batch = inventory.items;
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha = (data: Buffer) => createHash("sha256").update(data).digest("hex");

function unpack(zip: Buffer) {
  const files = new Map<string, Buffer>();
  let p = 0;
  while (zip.readUInt32LE(p) === 0x04034b50) {
    expect(zip.readUInt16LE(p + 6) & 9).toBe(0);
    expect(zip.readUInt16LE(p + 8)).toBe(8);
    const n = zip.readUInt16LE(p + 26), len = zip.readUInt32LE(p + 18);
    const name = zip.toString("ascii", p + 30, p + 30 + n);
    expect(name).toMatch(/^(?:modelo\.glb|CREDITOS\.txt|LEIA-ME\.md|LICENSE\.txt|manifesto\.json)$/);
    expect(files.has(name)).toBe(false);
    const start = p + 30 + n + zip.readUInt16LE(p + 28);
    expect(start + len).toBeLessThan(zip.length);
    const data = inflateRawSync(zip.subarray(start, start + len), { maxOutputLength: 3_250_000 });
    expect(data.length).toBe(zip.readUInt32LE(p + 22));
    files.set(name, data);
    p = start + len;
  }
  expect(zip.readUInt32LE(p)).toBe(0x02014b50);
  return files;
}

type Glb = {
  asset: {version: string}; buffers: {byteLength: number; uri?: string}[];
  images?: {uri?: string; mimeType: string; bufferView: number}[];
  bufferViews: {buffer: number; byteOffset?: number; byteLength: number}[];
  meshes: {primitives: {indices: number; mode?: number; attributes: Record<string, number>}[]}[]; accessors: {count: number}[];
  textures: {source: number}[];
  materials: {pbrMetallicRoughness: {baseColorTexture: {index: number}; metallicRoughnessTexture: {index: number}}; emissiveTexture?: unknown; emissiveFactor?: number[]}[];
  skins?: unknown[]; animations?: unknown[]; extensionsRequired?: unknown[]; nodes: {name?: string}[];
};

it("preserva três funções de relevo, sem contar textura, perspectiva ou variação", () => {
  expect(batch).toHaveLength(3);
  expect(new Set(batch.map(row => row.author))).toEqual(new Set(["Roforge"]));
  expect(inventory.visualDedup.pairs).toHaveLength(3);
  expect(inventory.visualDedup.maxBatch).toBeLessThan(.7);
  expect(inventory.historicalComparison.batch).toBe(405);
  for (const values of [batch.map(r => r.slug), batch.map(r => r.source.role), batch.map(r => r.source.modelSha256), batch.map(r => r.source.canonicalTriangleSha256)]) {
    expect(new Set(values).size).toBe(3);
  }
  expect(batch.flatMap(row => row.source.imagesEmbedded)).toHaveLength(6);
  expect(batch.reduce((sum, row) => sum + row.source.triangles, 0)).toBe(29240);
});

for (const r of batch) {
  it("entrega ZIP verificável de " + r.slug, async () => {
    const item = await getAssetEntry(r.slug);
    expect(item?.categories).toEqual(["3d"]);
    expect(item?.origin).toBe("own");
    expect(item?.sourceUrl).toBe(r.sourceUrl);
    expect(item?.author).toBe(r.author);
    expect(item?.downloadUrl).toBe(r.file);
    expect(item?.license).toBe("MIT");
    expect(item?.previewUrl).toBe(r.preview);
    const preview = await readFile("public" + r.preview);
    expect(preview.toString("ascii", 8, 12)).toBe("WEBP");
    expect(sha(preview)).toBe(r.previewSha256);
    const resp = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + r.slug + "/download"), r.slug);
    expect(resp.status).toBe(200);
    expect(resp.headers.get("content-type")).toBe("application/zip");
    const zip = Buffer.from(await resp.arrayBuffer());
    expect(zip.length).toBe(r.bytes); expect(sha(zip)).toBe(r.sha256);
    const members = unpack(zip);
    expect([...members.keys()].sort()).toEqual(Object.keys(r.members).sort());
    for (const [name, hash] of Object.entries(r.members)) expect(sha(members.get(name)!)).toBe(hash);
    expect(JSON.parse(members.get("manifesto.json")!.toString("utf8"))).toEqual(r.source);
    const lic = members.get("LICENSE.txt")!;
    expect(sha(lic)).toBe(r.source.licenseSha256);
    expect(lic.toString()).toMatch(/^MIT License\n/);
    expect(members.get("CREDITOS.txt")!.toString()).toContain(r.author);
    expect(members.get("CREDITOS.txt")!.toString()).toContain(r.sourceUrl);
    const b = members.get("modelo.glb")!; expect(sha(b)).toBe(r.source.modelSha256);
    expect(b.toString("ascii", 0, 4)).toBe("glTF"); expect(b.readUInt32LE(4)).toBe(2);
    expect(b.readUInt32LE(8)).toBe(b.length); expect(b.length).toBe(r.source.modelBytes);
    expect(b.toString("ascii", 16, 20)).toBe("JSON");
    const end = 20 + b.readUInt32LE(12), bin = b.subarray(end + 8);
    expect(b.readUInt32LE(end)).toBe(bin.length); expect(b.toString("ascii", end + 4, end + 8)).toBe("BIN\0");
    const g: Glb = JSON.parse(b.toString("utf8", 20, end));
    expect(g.asset.version).toBe("2.0"); expect(g.buffers).toHaveLength(1);
    expect(g.buffers[0].uri).toBeUndefined();
    expect(bin.length - g.buffers[0].byteLength).toBeGreaterThanOrEqual(0);
    expect(bin.length - g.buffers[0].byteLength).toBeLessThan(4);
    expect(g.skins).toBeUndefined(); expect(g.animations).toBeUndefined(); expect(g.extensionsRequired).toBeUndefined();
    expect((g.meshes).length).toBe(1);
    expect(g.nodes.every(o => !/^(?:COL_|SOCKET_)|_(?:COL|LOD[12])$/i.test(o.name ?? ""))).toBe(true);
    let tris = 0;
    for (const mesh of g.meshes) for (const p of mesh.primitives) {
      expect(p.mode ?? 4).toBe(4);
      expect(p.attributes.TEXCOORD_0).toBeDefined();
      expect(g.accessors[p.attributes.TEXCOORD_0].count).toBe(g.accessors[p.attributes.POSITION].count);
      tris += g.accessors[p.indices].count / 3;
    }
    expect(tris).toBe(r.source.triangles);
    expect(g.nodes).toHaveLength(1);
    expect(r.source.topology.openEdges).toBe(0);
    expect(r.source.uvTrianglesWithDegenerateCoordinates).toBe(0);
    expect(tris).toBeLessThanOrEqual(20_000);
    expect(r.source.topology.nonManifold).toBe(0);
    expect(r.source.topology.degenerate).toBe(0);
    expect(r.source.topology.signedVolumeM3).toBeGreaterThan(0);
    expect(r.source.studioTested).toBe(false);
    expect(r.source.scriptsIncluded).toBe(false);
    expect(r.source.vfxIncluded).toBe(false);
    expect(r.source.collisionPrepared).toBe(false);


    expect(g.materials).toHaveLength(1);
    const mat = g.materials[0];
    expect(mat.emissiveTexture).toBeUndefined();
    expect((mat.emissiveFactor ?? []).every(ch => ch === 0)).toBe(true);
    expect(g.images).toHaveLength(2);
    const indices = [mat.pbrMetallicRoughness.baseColorTexture.index, mat.pbrMetallicRoughness.metallicRoughnessTexture.index];
    expect(new Set(indices).size).toBe(2);
    expect(indices.map(i => {
      const im = g.images![g.textures[i].source];
      expect(im.uri).toBeUndefined(); expect(im.mimeType).toBe("image/png");
      const v = g.bufferViews[im.bufferView], start = v.byteOffset ?? 0;
      expect(v.buffer).toBe(0); expect(start + v.byteLength).toBeLessThanOrEqual(bin.length);
      const png = bin.subarray(start, start + v.byteLength);
      expect(png.subarray(0,8).toString("hex")).toBe("89504e470d0a1a0a");
      expect(png.toString("ascii",12,16)).toBe("IHDR");
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([768,768]);
      return sha(png);
    })).toEqual(r.source.imagesEmbedded.map(map => map.sha256));
  });
}
