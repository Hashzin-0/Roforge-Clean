import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-roforge-laboratorio-densidade-uv-20261222.json";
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


it("registra uma prática com falha anisotrópica mensurável, não quatro modelos de catálogo", () => {
  expect(batch.exerciseNotProductionAsset).toBe(true);
  expect(batch.capturedValidation.source.map(x=>x.texelsPerMeter)).toEqual([[128,128],[64,128],[128,128],[128,128]]);
  expect(batch.capturedValidation.roundtripFrontTriangles.map(x=>x.slice(1))).toEqual(Array.from({length:4},()=>[128,128]));
  expect(batch.capturedValidation.studio).toBe(false);
});

it("serve a cena Blender, checker e GLB de referência autocontido sem rig", async () => {
  expect(await getAssetEntry(batch.slug)).toMatchObject({categories:["3d"],author:"Roforge",origin:"own",license:"MIT",downloadUrl:batch.download,previewUrl:batch.preview});
  const response = await assetDownload(new NextRequest("https://roforge.local/api/v3.5/assets/" + batch.slug + "/download"),batch.slug);
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("application/zip");
  const bytes = Buffer.from(await response.arrayBuffer());
  expect(bytes.length).toBe(batch.zipBytes);
  expect(sha(bytes)).toBe(batch.zipSha256);
  const files = unzip(bytes);
  expect([...files.keys()].sort()).toEqual(Object.keys(batch.membersSha256).sort());
  for (const [name,hash] of Object.entries(batch.membersSha256)) expect(sha(files.get(name)!)).toBe(hash);
  const blend = files.get("Laboratorio-UV.blend")!;
  expect(blend.subarray(0,4).toString("hex")).toBe("28b52ffd");
  const png = files.get("Checker-512.png")!;
  expect([png.readUInt32BE(16),png.readUInt32BE(20)]).toEqual([512,512]);
  const glb = files.get("Paineis-Corrigidos.glb")!;
  expect(glb.toString("ascii",0,4)).toBe("glTF");
  expect(glb.readUInt32LE(4)).toBe(2);
  const n = glb.readUInt32LE(12);
  const j = JSON.parse(glb.toString("utf8",20,20+n));
  expect(j.meshes).toHaveLength(2);
  expect(j.images).toHaveLength(1);
  expect(j.images[0]).toMatchObject({mimeType:"image/png"});
  expect(j.images[0].uri).toBeUndefined();
  expect(j.buffers[0].uri).toBeUndefined();
  expect(j.animations).toBeUndefined();
  expect(j.skins).toBeUndefined();
  expect(files.get("LEIA-ME.md")!.toString()).toContain("Não foi aberto no Roblox Studio");
  const preview = await readFile("public" + batch.preview);
  expect(sha(preview)).toBe(batch.previewSha256);
});
