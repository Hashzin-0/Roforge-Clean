import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-the-base-mesh-civil-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";
import { fetchAssetChunk } from "./server/asset-fetch";

const sha = (data: Buffer) => createHash("sha256").update(data).digest("hex");

it("registra famílias únicas em quatro pacotes CC0 pequenos e rastreáveis", async () => {
  expect(batch.items.length).toBeGreaterThanOrEqual(20);
  expect(new Set(batch.items.map(({ sourceAssetId }) => sourceAssetId)).size).toBe(batch.items.length);
  expect(new Set(batch.items.map(({ geometrySha256 }) => geometrySha256)).size).toBe(batch.items.length);
  expect(new Set(batch.items.map(({ sourceSha256 }) => sourceSha256)).size).toBe(batch.items.length);
  expect(batch.packs).toHaveLength(4);
  expect(batch.packs.reduce((n, p) => n + p.models, 0)).toBe(batch.items.length);
  expect(batch.license.id).toBe("CC0-1.0");
  expect(batch.license.evidence).toBe("https://www.thebasemesh.com/faq");
  for (const pack of batch.packs) {
    const data = await readFile(pack.path);
    expect(data.length).toBe(pack.bytes);
    expect(pack.bytes).toBeLessThan(4_000_000);
    expect(sha(data)).toBe(pack.sha256);
    expect(data.includes(Buffer.from("LICENCA-CC0.txt"))).toBe(true);
    expect(data.includes(Buffer.from("CREDITOS.txt"))).toBe(true);
  }
});

for (const row of batch.items) {
  it("serve o GLB original da fonte: " + row.slug, async () => {
    const entry = await getAssetEntry(row.slug);
    if (entry?.remote?.provider !== "member") throw new Error("GLB sem entrega");
    expect(entry.license).toBe("CC0-1.0");
    expect(entry.sourceUrl).toBe(row.sourceUrl);
    expect(row.maxTrianglesPerPrimitive).toBeLessThanOrEqual(20_000);
    expect(row.delivery.sha256).toBe(row.sourceSha256);
    const url = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
    for (const query of ["", "?preview=1"]) {
      const res = await assetDownload(new NextRequest(url + query), row.slug);
      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toBe("model/gltf-binary");
      const data = Buffer.from(await res.arrayBuffer());
      expect(data.length).toBe(row.sourceBytes);
      expect(sha(data)).toBe(row.sourceSha256);
      expect(data.subarray(0, 4).toString()).toBe("glTF");
      expect(data.readUInt32LE(4)).toBe(2);
      expect(data.readUInt32LE(8)).toBe(data.length);
      const length = data.readUInt32LE(12);
      const gltf = JSON.parse(data.subarray(20, 20 + length).toString()) as {
        meshes: { primitives: { attributes: { TEXCOORD_0?: number } }[] }[];
        images?: unknown[];
        animations?: unknown[];
        buffers: { uri?: string }[];
        extensionsRequired?: unknown[];
      };
      expect(gltf.buffers).toHaveLength(1);
      expect(gltf.buffers[0]?.uri).toBeUndefined();
      expect(gltf.images ?? []).toHaveLength(0);
      expect(gltf.animations ?? []).toHaveLength(0);
      expect(gltf.extensionsRequired ?? []).toHaveLength(0);
      expect(gltf.meshes.some(({ primitives }) => primitives.some(({ attributes }) => attributes.TEXCOORD_0 !== undefined))).toBe(row.hasTexcoords);
    }
    expect((await fetchAssetChunk(entry, 0)).sha256).toBe(row.sourceSha256);
  });
}
