import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-dragoes-alados-esguios-20261222.json";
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
    expect(name).toMatch(/^(?:[a-z-]+\.(?:png|glb)|manifesto\.json|LEIA-ME\.txt|CREDITOS\.txt|LICENSE\.txt)$/);
    const child = inflateRawSync(data.subarray(start, end), { maxOutputLength: 5_000_000 });
    expect(child).toHaveLength(data.readUInt32LE(offset + 22));
    entries.set(name, child);
    offset = end;
  }
  expect(data.readUInt32LE(offset)).toBe(0x02014b50);
  return entries;
}
type Gltf = {
  asset: { version: string };
  buffers: { byteLength: number; uri?: string }[];
  bufferViews: { byteOffset?: number; byteLength: number; byteStride?: number }[];
  images: { mimeType: string; uri?: string; bufferView: number }[];
  nodes: { skin?: number; mesh?: number; name?: string }[];
  meshes: { primitives: { attributes: Record<string, number>; indices: number; mode?: number }[] }[];
  accessors: { count: number; type: string; componentType: number; bufferView: number; byteOffset?: number }[];
  skins: { joints: number[]; skeleton?: number }[];
  animations?: { name: string }[];
  extensionsRequired?: unknown[];
  cameras?: unknown[];
};
it("documenta duas criaturas e não conta posições, clipes ou variantes de rig", () => {
  expect(batch.map(r => r.author).sort()).toEqual(["Alex", "LasquetiSpice"]);
  expect(new Set(batch.map(r => r.media[0].sha256)).size).toBe(batch.length);
  expect(new Set(batch.map(r => r.sourceArchiveSha256)).size).toBe(batch.length);
  expect(batch.reduce((total, r) => total + r.bytes, 0)).toBeLessThan(3_500_000);
  expect(batch.every(r => r.category === "3d" && !r.studioTested)).toBe(true);
});

for (const row of batch) {
  it("serve o GLB auditado com licença, texturas e limites: " + row.slug, async () => {
    expect(await getAssetEntry(row.slug)).toMatchObject({
      categories: ["3d"], author: row.author, license: row.license, sourceUrl: row.sourceUrl,
      downloadUrl: row.file, previewUrl: row.preview, origin: "external", sizeBytes: row.bytes
    });
    const preview = await readFile("public" + row.preview);
    expect(preview.toString("ascii", 8, 12)).toBe("WEBP");
    expect(sha(preview)).toBe(row.previewSha256);
    const response = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(response.status).toBe(200);
    const body = Buffer.from(await response.arrayBuffer());
    expect(body).toHaveLength(row.bytes);
    expect(sha(body)).toBe(row.sha256);
    const zip = unzip(body);
    expect([...zip.keys()].sort()).toEqual(["CREDITOS.txt", "LEIA-ME.txt", "LICENSE.txt", "manifesto.json", "modelo.glb"]);
    for (const [name, hash] of Object.entries(row.membersSha256)) expect(sha(zip.get(name)!)).toBe(hash);
    expect(zip.get("CREDITOS.txt")?.toString()).toContain(row.sourceUrl);
    expect(zip.get("CREDITOS.txt")?.toString()).toContain(row.author);
    expect(zip.get("LICENSE.txt")?.toString()).toContain(row.licenseUrl);
    expect(zip.get("LEIA-ME.txt")?.toString()).toContain("não em Roblox Studio");
    expect(JSON.parse(zip.get("manifesto.json")!.toString()).media).toEqual(row.media);

    const f = zip.get("modelo.glb")!;
    expect(f.toString("ascii", 0, 4)).toBe("glTF");
    expect([f.readUInt32LE(4), f.readUInt32LE(8), f.readUInt32LE(16)]).toEqual([2, f.length, 0x4e4f534a]);
    const l = f.readUInt32LE(12);
    expect(f.readUInt32LE(24 + l)).toBe(0x004e4942);
    const bin = f.subarray(28 + l);
    const info = row.media[0];
    expect(sha(bin)).toBe(info.binarySha256);
    const d = JSON.parse(f.toString("utf8", 20, 20 + l)) as Gltf;
    expect(d.asset.version).toBe("2.0");
    expect(d.extensionsRequired ?? []).toEqual([]);
    expect(d.cameras ?? []).toEqual([]);
    expect(d.buffers).toHaveLength(1);
    expect(d.buffers[0].uri).toBeUndefined();
    expect(d.buffers[0].byteLength).toBe(bin.length);
    expect(d.images.every(i => !i.uri && Number.isInteger(i.bufferView) && ["image/png", "image/jpeg"].includes(i.mimeType))).toBe(true);
    expect(d.images.length).toBeGreaterThan(0);
    expect(d.meshes).toHaveLength(1);
    expect(d.skins).toHaveLength(1);
    expect(d.nodes.filter(n => n.mesh !== undefined)).toHaveLength(1);
    expect(d.animations?.map(a => a.name) ?? []).toEqual(info.animations);
    const p = d.meshes[0].primitives[0];
    expect(p.mode ?? 4).toBe(4);
    const num = d.accessors[p.indices].count;
    expect(num % 3).toBe(0);
    expect(num / 3).toBe(info.triangles);
    expect(info.triangles).toBeLessThanOrEqual(20_000);
    expect(Object.keys(p.attributes).filter(key => key.startsWith("TEXCOORD"))).toEqual(["TEXCOORD_0"]);
    const uv = d.accessors[p.attributes.TEXCOORD_0];
    expect([uv.type,uv.componentType]).toEqual(["VEC2",5126]);
    const uvView = d.bufferViews[uv.bufferView];
    const uvBase = (uvView.byteOffset ?? 0) + (uv.byteOffset ?? 0);
    let badUv = 0;
    for (let i = 0; i < uv.count; i++) {
      for (let k = 0; k < 2; k++) {
        const coord = bin.readFloatLE(uvBase + i * (uvView.byteStride ?? 8) + k * 4);
        if (!(coord >= 0 && coord <= 1)) badUv++;
      }
    }
    expect(badUv).toBe(0);
    const joints = d.skins[0].joints;
    expect(joints).toHaveLength(info.joints);
    expect(new Set(joints).size).toBe(joints.length);
    expect(joints.every(j => j < d.nodes.length && j >= 0)).toBe(true);
    const rootIndex = joints.indexOf(d.skins[0].skeleton ?? joints[0]);
    expect(rootIndex).toBeGreaterThanOrEqual(0);
    expect(p.attributes.JOINTS_1).toBeUndefined();
    const j = d.accessors[p.attributes.JOINTS_0];
    const w = d.accessors[p.attributes.WEIGHTS_0];
    expect([j.type,w.type]).toEqual(["VEC4","VEC4"]);
    expect(w.count).toBe(j.count);
    expect([5121, 5123]).toContain(j.componentType);
    expect(w.componentType).toBe(5126);
    const jSize = j.componentType === 5121 ? 1 : 2;
    const jView = d.bufferViews[j.bufferView];
    const wView = d.bufferViews[w.bufferView];
    const jBase = (jView.byteOffset ?? 0) + (j.byteOffset ?? 0);
    const wBase = (wView.byteOffset ?? 0) + (w.byteOffset ?? 0);
    const check = { badWeights: 0, unweighted: 0, rootWeight: 0, max: 0 };
    for (let i = 0; i < w.count; i++) {
      let active = 0;
      let total = 0;
      for (let k = 0; k < 4; k++) {
        const jo = jBase + i * (jView.byteStride ?? 4 * jSize) + k * jSize;
        const bone = jSize === 1 ? bin.readUInt8(jo) : bin.readUInt16LE(jo);
        const value = bin.readFloatLE(wBase + i * (wView.byteStride ?? 16) + k * 4);
        if (!Number.isFinite(value) || value < 0 || bone >= joints.length) check.badWeights++;
        if (value > 1e-5) {
          active++;
          if (bone === rootIndex) check.rootWeight++;
        }
        total += value;
      }
      if (!active || Math.abs(total - 1) > 0.001) check.unweighted++;
      check.max = Math.max(check.max, active);
    }
    expect(check).toEqual({ badWeights: 0, unweighted: 0, rootWeight: 0, max: info.maxInfluences });
  });
}
