import {existsSync as legacyVaultExists} from "node:fs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import manifest from "../../assets/curadoria-vinish-dragoes-terra-ninho-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const digest = (b: Buffer) => createHash("sha256").update(b).digest("hex");

function unpackArchive(zip: Buffer) {
  const files = new Map<string, Buffer>();
  for (let off = 0; off + 30 <= zip.length && zip.readUInt32LE(off) === 0x04034b50;) {
    expect(zip.readUInt16LE(off + 8)).toBe(8);
    const n = zip.readUInt16LE(off + 26), x = zip.readUInt16LE(off + 28);
    const name = zip.toString("ascii", off + 30, off + 30 + n);
    const start = off + 30 + n + x, end = start + zip.readUInt32LE(off + 18);
    expect(end).toBeLessThanOrEqual(zip.length);
    expect(files.has(name)).toBe(false);
    files.set(name, inflateRawSync(zip.subarray(start, end), { maxOutputLength: 4_000_000 }));
    off = end;
  }
  return files;
}

type Document = {
  asset: { copyright: string };
  accessors: { count: number; type: string }[];
  meshes: { primitives: { indices: number; attributes: { JOINTS_0?: number; WEIGHTS_0?: number } }[] }[];
  skins: { joints: number[] }[];
  images: { name: string; mimeType: string; bufferView: number }[];
  bufferViews: { byteOffset?: number; byteLength: number }[];
  buffers: { byteLength: number; uri?: string }[];
  animations?: unknown;
  extensionsRequired?: unknown;
};

it("serves two independent, attributed GLBs containing only local embedded meshes, materials and joint data", async () => {
  expect(manifest.entries).toHaveLength(2);
  for (const entry of manifest.entries) {
    const item = manifest.audit.find(a => a.slug === entry.slug)!;
    expect(await getAssetEntry(entry.slug)).toMatchObject({
      categories: ["3d"], author: "vinish.dev", license: "CC-BY-4.0", origin: "external", sourceUrl: item.originalGlb,
    });
    const address = "https://roforge.local/api/v3.5/assets/" + entry.slug + "/download";
    const res = await assetDownload(new NextRequest(address), entry.slug);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/zip");
    const zip = Buffer.from(await res.arrayBuffer());
    expect(zip.length).toBe(entry.sizeBytes);
    expect(digest(zip)).toBe(item.zipSha256);
    const files = unpackArchive(zip);
    const model = entry.slug + ".glb";
    expect([...files.keys()].sort()).toEqual(["LEIA-ME.md", "LICENSE.txt", model]);
    expect(digest(files.get("LICENSE.txt")!)).toBe(item.licenseSha256);
    expect(files.get("LEIA-ME.md")?.toString()).toContain(item.originalGlb);
    const glb = files.get(model)!;
    expect(digest(glb)).toBe(item.deliveredSha256);
    expect(glb.toString("ascii", 0, 4)).toBe("glTF");
    expect(glb.readUInt32LE(4)).toBe(2);
    expect(glb.readUInt32LE(8)).toBe(glb.length);
    const n = glb.readUInt32LE(12);
    expect(glb.toString("ascii", 16, 20)).toBe("JSON");
    const json = glb.toString("utf8", 20, 20 + n);
    const d = JSON.parse(json) as Document;
    const binary = glb.subarray(28 + n);
    expect(d.asset.copyright).toBe(item.credit);
    expect(d.animations).toBeUndefined();
    expect(d.extensionsRequired).toBeUndefined();
    expect(d.buffers).toHaveLength(1);
    expect(json).not.toMatch(/"uri"\s*:/i);
    expect(d.skins[0]?.joints).toHaveLength(item.joints);
    const primitives = d.meshes.flatMap(mesh => mesh.primitives);
    expect(primitives.map(p => d.accessors[p.indices]!.count / 3)).toEqual(item.trianglesPerPrimitive);
    expect(Math.max(...item.trianglesPerPrimitive)).toBeLessThan(20000);
    for (const p of primitives) {
      expect(d.accessors[p.attributes.JOINTS_0!]?.type).toBe("VEC4");
      expect(d.accessors[p.attributes.WEIGHTS_0!]?.type).toBe("VEC4");
    }
    expect(d.images).toHaveLength(Object.keys(item.sameEmbeddedTextures).length);
    for (const im of d.images) {
      expect(im.mimeType).toBe("image/jpeg");
      const image = d.bufferViews[im.bufferView]!;
      const start = image.byteOffset ?? 0;
      const expected = item.sameEmbeddedTextures[im.name as keyof typeof item.sameEmbeddedTextures];
      expect(digest(binary.subarray(start, start + image.byteLength))).toBe(expected?.sha256);
    }
    const preview = await readFile("public" + entry.previewUrl);
    expect(preview.toString("ascii", 8, 12)).toBe("WEBP");
    expect(digest(preview)).toBe(item.previewSha256);
  }
});

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("does not count pose variations and indexes the actual Doom notes and preview paths", async () => {
  expect(new Set(manifest.audit.map(a => a.originalSha256)).size).toBe(2);
  const rel = "24 Catalogo/Vinish - Dragoes 3D de terra e ninho.md";
  const note = await readFile("vaults/doom/content/" + rel);
  const index = JSON.parse(await readFile("vaults/doom/index.json", "utf8")) as { path: string; size: number; kind: string }[];
  expect(index.filter(i => i.path === rel)).toEqual([{ path: rel, size: note.length, kind: "text" }]);
  const cfg = await readFile("next.config.ts", "utf8");
  for (const entry of manifest.entries) {
    expect(note.toString()).toContain(entry.slug);
    expect(cfg).toContain("./public" + entry.downloadUrl);
    expect(cfg).toContain("./public" + entry.previewUrl);
  }
  expect(manifest.audit.every(e => e.renderedInBlender && !e.studioPlaytested)).toBe(true);
});
