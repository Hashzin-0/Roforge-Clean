import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-smithsonian-ciencia-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";
import { fetchAssetChunk } from "./server/asset-fetch";

const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");

it("agrupa 13 objetos distintos em três ZIPs abaixo de 4 MB", async () => {
  expect(batch.items).toHaveLength(13);
  expect(new Set(batch.items.map((a) => a.packageId)).size).toBe(13);
  expect(new Set(batch.items.map((a) => a.geometrySha256)).size).toBe(13);
  expect(batch.packs).toHaveLength(3);
  for (const p of batch.packs) {
    const b = await readFile(p.path);
    expect(b.length).toBe(p.bytes);
    expect(p.bytes).toBeLessThan(4_000_000);
    expect(sha(b)).toBe(p.sha256);
    expect(b.includes(Buffer.from("CREDITS.txt"))).toBe(true);
  }
});

for (const row of batch.items) {
  it("serve a malha e os mapas do acervo sem Draco: " + row.slug, async () => {
    const item = await getAssetEntry(row.slug);
    if (item?.remote?.provider !== "member") throw new Error("GLB sem entrega");
    expect(item.sourceUrl).toBe(row.sourceUrl);
    expect(item.license).toBe("CC0-1.0");
    expect(row.maxTrianglesPerPrimitive).toBeLessThanOrEqual(20_000);
    expect(row.triangleCount).toBe(row.sourceTriangleCount);
    const uri = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
    for (const preview of [false, true]) {
      const r = await assetDownload(new NextRequest(uri + (preview ? "?preview=1" : "")), row.slug);
      expect(r.status).toBe(200);
      expect(r.headers.get("content-type")).toBe("model/gltf-binary");
      const b = Buffer.from(await r.arrayBuffer());
      expect(b.length).toBe(row.delivery.bytes);
      expect(sha(b)).toBe(row.delivery.sha256);
      expect(b.subarray(0, 4).toString()).toBe("glTF");
      const n = b.readUInt32LE(12);
      const x = JSON.parse(b.subarray(20, n + 20).toString()) as {
        asset: { extras: { sourceUrl: string; credit: string } };
        images: { uri?: string; bufferView: number }[];
        extensionsUsed?: string[];
        bufferViews: { byteOffset?: number; byteLength: number }[];
      };
      expect(x.extensionsUsed).toBeUndefined();
      expect(x.asset.extras.sourceUrl).toBe(row.sourceUrl);
      expect(x.asset.extras.credit).toBe(row.credits);
      expect(x.images.map((i) => {
        expect(i.uri).toBeUndefined();
        const v = x.bufferViews[i.bufferView];
        const start = n + 28 + (v.byteOffset ?? 0);
        return sha(b.subarray(start, start + v.byteLength));
      }).sort()).toEqual(row.images.map((i) => i.sha256).sort());
    }
    expect((await fetchAssetChunk(item, 0)).sha256).toBe(row.delivery.sha256);
  });
}
