import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-polyhaven-props-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("entrega quatro props realistas CC0 com texturas embutidas", async () => {
  const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
  expect(batch).toHaveLength(4);
  expect(new Set(batch.map(row => row.positionSha256)).size).toBe(4);
  for (const row of batch) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["3d"]);
    expect(item?.author).toContain("Poly Haven");
    expect(item?.license).toBe("CC0-1.0");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.previewUrl).toBe(row.file);
    expect(item?.downloadUrl).toBe(row.file);
    expect(row.maxTrianglesPerMesh).toBeLessThanOrEqual(16000);
    expect(row.textureMax).toBeLessThanOrEqual(512);
    const bytes = await readFile("public" + row.file);
    expect(sha(bytes)).toBe(row.sha256);
    expect(bytes).toHaveLength(row.bytes);
    const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
    expect(gltf.buffers[0].uri).toBeUndefined();
    expect(gltf.images.length).toBeGreaterThan(0);
    expect(gltf.images.every((i: { uri?: string; bufferView?: number }) => !i.uri && Number.isInteger(i.bufferView))).toBe(true);
    expect(gltf.animations ?? []).toEqual([]);
    const response = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("model/gltf-binary");
    expect(sha(Buffer.from(await response.arrayBuffer()))).toBe(row.sha256);
  }
}, 30000);
