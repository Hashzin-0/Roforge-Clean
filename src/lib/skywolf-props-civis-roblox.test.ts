import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-skywolf-props-civis-roblox-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha = (value: Buffer) => createHash("sha256").update(value).digest("hex");

function unpack(data: Buffer) {
  const files = new Map<string, Buffer>();
  let offset = 0;
  while (offset + 30 <= data.length && data.readUInt32LE(offset) === 0x04034b50) {
    expect(data.readUInt16LE(offset + 6) & 9).toBe(0);
    expect(data.readUInt16LE(offset + 8)).toBe(8);
    const compressed = data.readUInt32LE(offset + 18);
    const raw = data.readUInt32LE(offset + 22);
    const nameLen = data.readUInt16LE(offset + 26);
    const start = offset + 30 + nameLen + data.readUInt16LE(offset + 28);
    expect(start + compressed).toBeLessThanOrEqual(data.length);
    const name = data.toString("ascii", offset + 30, offset + 30 + nameLen);
    expect(name).toMatch(/^(?:modelo\.glb|manifesto\.json|CREDITOS\.txt|LEIA-ME\.txt|LICENSE-ROFORGE-MIT\.txt|LICENSE\.txt)$/);
    expect(files.has(name)).toBe(false);
    const member = inflateRawSync(data.subarray(start, start + compressed), { maxOutputLength: 1_000_000 });
    expect(member).toHaveLength(raw);
    files.set(name, member);
    offset = start + compressed;
  }
  expect(data.readUInt32LE(offset)).toBe(0x02014b50);
  return files;
}

interface Glb {
  asset: { version: string };
  buffers: Array<{ byteLength: number; uri?: string }>;
  images?: Array<{ bufferView?: number; uri?: string; mimeType: string }>;
  bufferViews: Array<{byteOffset?: number; byteLength: number}>;
  accessors: Array<{ count: number; type: string }>;
  meshes: Array<{ primitives: Array<{ mode?: number; indices: number }> }>;
  animations?: unknown[];
  skins?: unknown[];
  cameras?: unknown[];
  extensionsRequired?: unknown[];
}

it("entrega sete geometrias distintas, portes de fontes CC0 e paletas MIT declaradas", () => {
  expect(new Set(batch.map(row => row.source.gitBlob)).size).toBe(7);
  expect(new Set(batch.map(row => row.source.deliverSha256)).size).toBe(7);
  expect(batch.every(row => row.author === "Skywolf Game Studios" && row.category === "3d")).toBe(true);
  expect(batch.every(row => row.source.sourceCommit === "34f7e42800e3962df0f10c1e00ea4e6f1f4eaf4f" && row.license.includes("CC0-1.0") && row.license.includes("MIT"))).toBe(true);
});

for (const row of batch) {
  it("serve o GLB estático e independente, com crédito e SHA: " + row.slug, async () => {
    const entry = await getAssetEntry(row.slug);
    expect(entry?.categories).toEqual(["3d"]);
    expect(entry?.license).toBe(row.license);
    expect(entry?.sourceUrl).toBe(row.sourceUrl);
    expect(entry?.downloadUrl).toBe(row.file);
    expect(entry?.previewUrl).toBe(row.preview);
    expect(entry?.author).toBe(row.author);
    const preview = await readFile("public" + row.preview);
    expect(preview.toString("ascii", 8, 12)).toBe("WEBP");
    expect(sha(preview)).toBe(row.previewSha256);
    const resp = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(resp.status).toBe(200);
    expect(resp.headers.get("content-type")).toBe("application/zip");
    const zip = Buffer.from(await resp.arrayBuffer());
    expect(zip).toHaveLength(row.bytes);
    expect(sha(zip)).toBe(row.sha256);
    const files = unpack(zip);
    expect([...files.keys()].sort()).toEqual(Object.keys(row.membersSha256).sort());
    for (const [name, hash] of Object.entries(row.membersSha256)) {
      const file = files.get(name);
      if (!file) throw Error("Membro ausente: " + name);
      expect(sha(file)).toBe(hash);
    }
    const record = JSON.parse(files.get("manifesto.json")?.toString("utf8") ?? "{}");
    const cr = files.get("CREDITOS.txt")?.toString("utf8") ?? "";
    const lic = files.get("LICENSE.txt")?.toString("utf8") ?? "";
    expect(record.source).toEqual(row.source);
    expect(record.blender).toEqual(row.blender);
    expect(cr).toContain(row.author);
    expect(cr).toContain(row.sourceUrl);
    expect(lic).toContain("CC0 1.0 Universal");
    expect(sha(files.get("LICENSE.txt")!)).toBe(row.source.licenseNoticeSha256);
    expect(files.get("LICENSE-ROFORGE-MIT.txt")?.toString()).toContain("MIT License");
    expect(cr).toContain(row.source.missingImage);
    const glb = files.get("modelo.glb");
    if (!glb) throw Error("GLB ausente");
    expect(glb.toString("ascii", 0, 4)).toBe("glTF");
    expect(glb.readUInt32LE(4)).toBe(2);
    expect(glb.readUInt32LE(8)).toBe(glb.length);
    expect(sha(glb)).toBe(row.source.deliverSha256);
    expect(glb).toHaveLength(row.source.deliverSize);
    expect(sha(glb)).not.toBe(row.source.sha256);
    expect(row.source.paletteSRGB).toHaveLength(4);

    const jsonEnd = 20 + glb.readUInt32LE(12);
    expect(glb.toString("ascii", 16, 20)).toBe("JSON");
    const info = JSON.parse(glb.toString("utf8", 20, jsonEnd)) as Glb;
    expect(info.asset.version).toBe("2.0");
    expect(glb.subarray(jsonEnd + 4, jsonEnd + 8).toString("hex")).toBe("42494e00");
    expect(glb.readUInt32LE(jsonEnd)).toBe(glb.length - jsonEnd - 8);
    expect(info.buffers).toHaveLength(1);
    expect(info.buffers[0].uri).toBeUndefined();
    expect(info.images?.every((i) => i.uri === undefined && Number.isInteger(i.bufferView)) ?? true).toBe(true);
    expect(info.images).toHaveLength(1);
    const image = info.images![0];
    expect(image.mimeType).toBe("image/png");
    const view = info.bufferViews[image.bufferView!];
    const start = jsonEnd + 8 + (view.byteOffset ?? 0);
    const png = glb.subarray(start, start + view.byteLength);
    expect(sha(png)).toBe(row.source.paletteSha256);
    expect(png.readUInt32BE(16)).toBe(64);
    expect(png.readUInt32BE(20)).toBe(16);
    expect(info.animations?.length ?? 0).toBe(0);
    expect(info.skins?.length ?? 0).toBe(0);
    expect(info.cameras?.length ?? 0).toBe(0);
    expect(info.extensionsRequired?.length ?? 0).toBe(0);
    const counts = info.meshes.flatMap((m) => m.primitives.map((p) => {
      expect(p.mode ?? 4).toBe(4);
      expect(info.accessors[p.indices].type).toBe("SCALAR");
      expect(info.accessors[p.indices].count % 3).toBe(0);
      return info.accessors[p.indices].count / 3;
    }));
    expect(counts).toEqual(row.source.glb.primitiveTriangleCounts);
    expect(Math.max(...counts)).toBeLessThanOrEqual(20000);
    expect(counts.reduce((total, n) => total + n, 0)).toBe(row.blender.triangles);
    expect(row.blender.degenerateTriangles).toBe(0);
    expect(row.blender.topology.every((m) => m.boundaryOrNonManifoldEdges === 0 && m.zeroAreaFacesAfterWeld === 0)).toBe(true);
  });
}
