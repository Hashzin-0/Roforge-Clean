import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-ambientacao-vale-oficina-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");
function unzip(data: Buffer) {
  const entries = new Map<string, Buffer>();
  let offset = 0;
  while (offset + 30 <= data.length && data.readUInt32LE(offset) === 0x04034b50) {
    const len = data.readUInt16LE(offset + 26);
    const start = offset + 30 + len + data.readUInt16LE(offset + 28);
    const end = start + data.readUInt32LE(offset + 18);
    const name = data.toString("ascii", offset + 30, offset + 30 + len);
    expect(data.readUInt16LE(offset + 6) & 9).toBe(0);
    expect(data.readUInt16LE(offset + 8)).toBe(8);
    expect(end).toBeLessThanOrEqual(data.length);
    expect(entries.has(name)).toBe(false);
    expect(name).toMatch(/^(?:[a-z-]+\.(?:png|glb)|manifesto\.json|LEIA-ME\.txt|CREDITOS\.txt|LICENSE\.txt|AVISO-ORIGINAL\.txt)$/);
    const child = inflateRawSync(data.subarray(start, end), { maxOutputLength: 1_000_000 });
    expect(child).toHaveLength(data.readUInt32LE(offset + 22));
    entries.set(name, child);
    offset = end;
  }
  expect(data.readUInt32LE(offset)).toBe(0x02014b50);
  return entries;
}
type Gltf = {
  asset:{version:string};
  buffers?:Array<{uri?:string}>;
  images?:Array<{uri?:string; bufferView?:number}>;
  animations?:unknown[];
  skins?:unknown[];
  nodes?:Array<{skin?:number; weights?:number[]}>;
  meshes:Array<{primitives:Array<{indices:number;mode?:number;attributes:{POSITION:number}}>;}>;
  accessors:Array<{count:number}>;
  extensionsRequired?:string[];
};
it("conta oito famílias, sem fundos, versões de cor ou a fonte restritiva", () => {
  expect(batch).toHaveLength(8);
  expect(batch.filter(row => row.category === "3d")).toHaveLength(5);
  expect(batch.filter(row => row.category === "2d")).toHaveLength(3);
  expect(batch.filter(row => row.category === "3d").reduce((total, r) => total + r.media.length, 0)).toBe(8);
  expect(new Set(batch.map(row => row.sourceUrl)).size).toBe(3);
  expect(batch.every(r => r.license === "CC0-1.0" && !r.studioTested && !/playground|poly-island/.test(r.sourceUrl))).toBe(true);
});

for (const row of batch) {
  it("entrega adereço inerte e rastreável: " + row.slug, async () => {
    expect(await getAssetEntry(row.slug)).toMatchObject({ categories: [row.category], origin: "external", author: row.author, sourceUrl: row.sourceUrl, license: "CC0-1.0", downloadUrl: row.file, previewUrl: row.preview });
    expect(sha(await readFile("public" + row.preview))).toBe(row.previewSha256);
    const response = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(response.status).toBe(200);
    const body = Buffer.from(await response.arrayBuffer());
    expect(body).toHaveLength(row.bytes);
    expect(sha(body)).toBe(row.sha256);
    const zip = unzip(body);
    expect([...zip.keys()].sort()).toEqual(Object.keys(row.membersSha256).sort());
    for (const [name, hash] of Object.entries(row.membersSha256)) expect(sha(zip.get(name)!)).toBe(hash);
    expect(zip.get("CREDITOS.txt")?.toString()).toContain(row.author);
    expect(zip.get("LICENSE.txt")?.toString()).toContain("CC0 1.0 Universal");
    expect(zip.get("LEIA-ME.txt")?.toString()).toContain("Roblox Studio");
    expect(JSON.parse(zip.get("manifesto.json")!.toString()).media).toEqual(row.media);
    for (const item of row.media) {
      const f = zip.get(item.file)!;
      expect(sha(f)).toBe(item.sha256);
      if ("triangles" in item) {
        expect(f.subarray(0, 4).toString()).toBe("glTF");
        expect([f.readUInt32LE(4), f.readUInt32LE(8), f.readUInt32LE(16)]).toEqual([2, f.length, 0x4e4f534a]);
        const l = f.readUInt32LE(12);
        const data = JSON.parse(f.toString("utf8", 20, 20 + l)) as Gltf;
        expect(data.asset.version).toBe("2.0");
        expect(data.animations ?? []).toHaveLength(0);
        expect(data.skins ?? []).toHaveLength(0);
        expect(data.extensionsRequired ?? []).toHaveLength(0);
        expect(data.nodes?.every(n => n.skin === undefined && n.weights === undefined)).toBe(true);
        expect(data.buffers?.every(buff => !buff.uri)).toBe(true);
        expect((data.images ?? []).every(image => !image.uri && typeof image.bufferView === "number")).toBe(true);
        const counts = data.meshes.flatMap(mesh => mesh.primitives.map(p => data.accessors[p.indices].count / 3));
        expect(counts.reduce((a, b) => a + b, 0)).toBe(item.triangles);
        expect(f.readUInt32LE(24 + l)).toBe(0x004e4942);
        expect(sha(f.subarray(28 + l))).toBe(item.geometryBinSha256);
      } else {
        expect(f.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
        expect([f.readUInt32BE(16), f.readUInt32BE(20)]).toEqual(item.size);
        expect(f[25]).toBe(6);
        const [x, y, w, h] = item.source.cropXYXY;
        expect([w-x,h-y]).toEqual(item.size);
      }
    }
  });
}
