import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import data from "../../assets/curadoria-acervos-industria-natureza-retro-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";
import { fetchAssetChunk } from "./server/asset-fetch";

const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");

it("identifica 21 geometrias distintas em três arquivos por família", async () => {
  expect(data.items).toHaveLength(21);
  expect(new Set(data.items.map((r) => r.geometrySha256)).size).toBe(21);
  expect(new Set(data.items.map((r) => r.normalizedShapeSha256)).size).toBe(21);
  expect(data.packs).toHaveLength(3);
  expect(data.items.filter((r) => r.group === "factory")).toHaveLength(12);
  expect(data.items.filter((r) => r.group === "nature")).toHaveLength(7);
  expect(data.items.filter((r) => r.group === "retro")).toHaveLength(2);
  for (const pack of data.packs) {
    const bytes = await readFile(pack.path);
    expect(bytes.length).toBe(pack.bytes);
    expect(pack.bytes).toBeLessThan(4_000_000);
    expect(sha(bytes)).toBe(pack.sha256);
  }
});

for (const r of data.items) {
  it("entrega GLB com os créditos e mapas internos de " + r.slug, async () => {
    const entry = await getAssetEntry(r.slug);
    if (entry?.remote?.provider !== "member") throw Error("GLB sem entrega");
    expect(entry.categories).toEqual(["3d"]);
    expect(r.triangleCount).toBeGreaterThan(0);
    expect(r.triangleCount).toBeLessThan(20_000);
    expect(entry.sourceUrl).toBe(r.sourceUrl);
    expect(entry.license).toBe(r.license);
    expect(entry.remote).toEqual(r.delivery);
    const url = "https://example.test/api/v3.5/assets/" + r.slug + "/download";
    for (const preview of [false, true]) {
      const d = await assetDownload(new NextRequest(url + (preview ? "?preview=1" : "")), r.slug);
      expect(d.status).toBe(200);
      expect(d.headers.get("content-type")).toBe("model/gltf-binary");
      const b = Buffer.from(await d.arrayBuffer());
      expect(b.length).toBe(r.delivery.bytes);
      expect(sha(b)).toBe(r.delivery.sha256);
      if (preview) continue;
      expect(b.readUInt32LE(8)).toBe(b.length);
      const jsonLen = b.readUInt32LE(12);
      const gltf = JSON.parse(b.subarray(20, 20 + jsonLen).toString()) as {
        asset: { extras: { sourceUrl: string; license: string; author: string } };
        images?: Array<{ uri?: string; bufferView: number }>;
        bufferViews: Array<{ byteOffset: number; byteLength: number }>;
      };
      expect(gltf.asset.extras.sourceUrl).toBe(r.sourceUrl);
      expect(gltf.asset.extras.license).toBe(r.license);
      expect(gltf.asset.extras.author).toBe(r.author);
      const textureHashes = (gltf.images ?? []).map((i) => {
        expect(i.uri).toBeUndefined();
        const v = gltf.bufferViews[i.bufferView];
        const start = 28 + jsonLen + (v.byteOffset ?? 0);
        return sha(b.subarray(start, start + v.byteLength));
      });
      expect(textureHashes.sort()).toEqual(r.textureMaps.map((t) => t.deliveredSha256).sort());
    }
    const chunk = await fetchAssetChunk(entry, 0);
    expect(chunk.sha256).toBe(r.delivery.sha256);
    expect(Buffer.from(chunk.data, "base64").length).toBe(chunk.bytes);
  });
}
