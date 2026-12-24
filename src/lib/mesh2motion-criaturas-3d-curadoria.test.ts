import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-mesh2motion-criaturas-3d-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";
import { fetchAssetChunk } from "./server/asset-fetch";

const hash = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
type Animation = {
  name: string;
  channels: Array<{ target: { node: number; path: string } }>;
  samplers: Array<{ input: number; output: number; interpolation: string }>;
};
type GLB = {
  asset: { extras: { source: string; license: string } };
  animations: Animation[];
  accessors: Array<{ componentType: number; max?: number[]; bufferView: number }>;
  buffers: Array<{ byteLength: number; uri?: string }>;
  bufferViews: Array<{ byteOffset?: number; byteLength: number; buffer: number }>;
  skins: Array<{ joints: number[] }>;
  meshes: unknown[];
  images: Array<{ bufferView: number; uri?: string }>;
  extensionsRequired?: string[];
};

function zipMembers(zip: Buffer) {
  const members = new Map<string, Buffer>();
  let offset = 0;
  while (zip.readUInt32LE(offset) === 0x04034b50) {
    const size = zip.readUInt32LE(offset + 18);
    const length = zip.readUInt32LE(offset + 22);
    const nameLength = zip.readUInt16LE(offset + 26);
    const extraLength = zip.readUInt16LE(offset + 28);
    const name = zip.subarray(offset + 30, offset + 30 + nameLength).toString();
    const start = offset + 30 + nameLength + extraLength;
    expect(zip.readUInt16LE(offset + 8)).toBe(8);
    const entry = inflateRawSync(zip.subarray(start, start + size));
    expect(entry).toHaveLength(length);
    expect(members.has(name)).toBe(false);
    members.set(name, entry);
    offset = start + size;
  }
  expect(zip.readUInt32LE(offset)).toBe(0x02014b50);
  return members;
}

it("verifica o pacote, os créditos CC0 e os 11 movimentos distintos", async () => {
  expect(batch.source.license).toBe("CC0-1.0");
  expect(batch.roblox).toEqual({ avatarCompatibility: "custom-creature-rig", r6: false, r15: false, studioTested: false });
  const zip = await readFile(batch.pack.path);
  expect(zip).toHaveLength(batch.pack.bytes);
  expect(hash(zip)).toBe(batch.pack.sha256);
  const members = zipMembers(zip);
  for (const item of batch.items) {
    const file = members.get(item.entryName);
    if (!file) throw Error("GLB ausente no ZIP");
    expect(hash(file)).toBe(item.sha256);
  }
  const cc = members.get(batch.pack.licenseEntry);
  const app = members.get("LICENSE-Mesh2Motion-CC0.txt");
  if (!cc || !app) throw Error("licença ausente");
  expect(hash(cc)).toBe(batch.source.artLicenseSha256);
  expect(hash(app)).toBe(batch.source.appLicenseSha256);
  expect(members.get(batch.pack.sourceEntry)?.toString()).toContain(batch.source.appLicense);
  expect(members.size).toBe(10);
  expect(batch.items).toHaveLength(7);
  expect(new Set(batch.items.map(row => row.model.sha256)).size).toBe(5);
  const clips = batch.items.flatMap(r => r.clips);
  expect(clips).toHaveLength(11);
  expect(new Set(clips.map(c => c.motionSha256)).size).toBe(11);
  expect(clips.every(c => c.blender.movesMesh && c.animatedChannels >= 4)).toBe(true);
});

for (const row of batch.items) {
  it("entrega, pré-visualiza e recompõe " + row.slug, async () => {
    const item = await getAssetEntry(row.slug);
    if (item?.remote?.provider !== "member") throw Error("GLB indisponível");
    expect(item.categories).toEqual(["animations"]);
    expect(item.license).toBe(batch.source.license);
    expect(item.remote).toEqual(row.delivery);
    const url = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
    const [download, preview] = await Promise.all([
      assetDownload(new NextRequest(url), row.slug),
      assetDownload(new NextRequest(url + "?preview=1"), row.slug),
    ]);
    expect(download.status).toBe(200);
    expect(preview.status).toBe(200);
    expect(download.headers.get("content-type")).toBe("model/gltf-binary");
    expect(download.headers.get("content-disposition")).toMatch(/^attachment/);
    expect(preview.headers.get("content-disposition")).toMatch(/^inline/);
    const glb = Buffer.from(await download.arrayBuffer());
    const signature = hash(glb);
    expect(signature).toBe(row.delivery.sha256);
    expect(hash(Buffer.from(await preview.arrayBuffer()))).toBe(signature);
    expect(glb.toString("ascii", 0, 4)).toBe("glTF");
    expect(glb.readUInt32LE(4)).toBe(2);
    expect(glb.readUInt32LE(8)).toBe(glb.length);
    const end = 20 + glb.readUInt32LE(12);
    expect(glb.toString("ascii", 16, 20)).toBe("JSON");
    expect(glb.toString("ascii", end + 4, end + 8)).toBe("BIN\0");
    const d = JSON.parse(glb.subarray(20, end).toString()) as GLB;
    expect(d.asset.extras.license).toBe(batch.source.licenseUrl);
    expect(d.asset.extras.source).toBe(batch.source.url);
    expect(d.buffers).toEqual([{ byteLength: glb.readUInt32LE(end) }]);
    expect(d.meshes).toHaveLength(1);
    expect(d.images).toHaveLength(1);
    expect(d.images[0].uri).toBeUndefined();
    expect(d.bufferViews[d.images[0].bufferView].byteLength).toBeGreaterThan(0);
    expect(d.extensionsRequired).toBeUndefined();
    expect(d.skins[0].joints).toHaveLength(row.bones);
    expect(d.animations.map(a => a.name)).toEqual(row.clips.map(c => c.name));
    for (const [at, a] of d.animations.entries()) {
      expect(a.channels).toHaveLength(row.clips[at].channels);
      expect(a.channels.every(c => d.skins[0].joints.includes(c.target.node))).toBe(true);
      expect(a.samplers.every(s => d.accessors[s.output].componentType === 5126)).toBe(true);
      expect(Math.max(...a.samplers.map(s => d.accessors[s.input].max?.[0] ?? NaN))).toBeCloseTo(row.clips[at].seconds, 5);
    }
    const chunks: Buffer[] = [];
    let offset: number | null = 0;
    while (offset !== null) {
      const chunk = await fetchAssetChunk(item, offset);
      expect(chunk.sha256).toBe(signature);
      expect(chunk.offset).toBe(offset);
      const bytes = Buffer.from(chunk.data, "base64");
      expect(bytes).toHaveLength(chunk.bytes);
      expect(bytes.length).toBeGreaterThan(0);
      expect(chunk.nextOffset).toBe(offset + bytes.length < glb.length ? offset + bytes.length : null);
      chunks.push(bytes);
      offset = chunk.nextOffset;
    }
    expect(hash(Buffer.concat(chunks))).toBe(signature);
  }, 30000);
}
