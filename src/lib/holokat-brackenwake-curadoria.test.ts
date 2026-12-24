import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-holokat-brackenwake-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";
import { fetchAssetChunk } from "./server/asset-fetch";

const sha = (data: Buffer) => createHash("sha256").update(data).digest("hex");

it("conserva o mesmo aviso MIT em cada ZIP e registra somente 23 famílias", async () => {
  expect(batch.items).toHaveLength(23);
  expect(new Set(batch.items.map(({ sourceAssetId }) => sourceAssetId)).size).toBe(23);
  expect(new Set(batch.items.map(({ geometrySha256 }) => geometrySha256)).size).toBe(23);
  expect(batch.packs).toHaveLength(3);
  for (const pack of batch.packs) {
    const data = await readFile(pack.path);
    expect(data.length).toBe(pack.bytes);
    expect(pack.bytes).toBeLessThan(4_000_000);
    expect(sha(data)).toBe(pack.sha256);
    expect(data.includes(Buffer.from("LICENSE-MIT.txt"))).toBe(true);
    expect(data.includes(Buffer.from("CREDITOS.txt"))).toBe(true);
  }
});

for (const row of batch.items) {
  it("serve a geometria original e sua licença MIT: " + row.slug, async () => {
    const entry = await getAssetEntry(row.slug);
    if (entry?.remote?.provider !== "member") throw new Error("GLB sem entrega");
    expect(entry.license).toBe("MIT");
    expect(entry.sourceUrl).toBe(row.sourceUrl);
    expect(row.maxTrianglesPerPrimitive).toBeLessThanOrEqual(20_000);
    const url = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
    for (const query of ["", "?preview=1"]) {
      const res = await assetDownload(new NextRequest(url + query), row.slug);
      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toBe("model/gltf-binary");
      const data = Buffer.from(await res.arrayBuffer());
      expect(data.length).toBe(row.delivery.bytes);
      expect(sha(data)).toBe(row.delivery.sha256);
      expect(data.subarray(0, 4).toString()).toBe("glTF");
      const length = data.readUInt32LE(12);
      const gltf = JSON.parse(data.subarray(20, 20 + length).toString()) as {
        asset: { extras: { roforgeAttribution: { source: string; licenseText: string } } };
        meshes: { primitives: { attributes: { COLOR_0?: number } }[] }[];
        images?: unknown[];
        animations?: unknown[];
        buffers: { uri?: string }[];
      };
      expect(gltf.asset.extras.roforgeAttribution.source).toBe(row.sourceUrl);
      expect(gltf.asset.extras.roforgeAttribution.licenseText).toContain("Copyright (c) 2026 Holokat");
      expect(gltf.asset.extras.roforgeAttribution.licenseText).toContain("permission notice shall be included");
      expect(gltf.buffers).toHaveLength(1);
      expect(gltf.buffers[0]?.uri).toBeUndefined();
      expect(gltf.images ?? []).toHaveLength(0);
      expect(gltf.animations ?? []).toHaveLength(0);
      expect(gltf.meshes.some(({ primitives }) => primitives.some(({ attributes }) => attributes.COLOR_0 !== undefined))).toBe(row.hasVertexColors);
      expect(sha(data.subarray(28 + length))).toBe(row.sourceBinaryChunkSha256);
    }
    expect((await fetchAssetChunk(entry, 0)).sha256).toBe(row.delivery.sha256);
  });
}
