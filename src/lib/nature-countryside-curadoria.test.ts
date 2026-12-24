import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-nature-countryside-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("entrega 31 modelos rurais CC0 de sete seções", async () => {
  const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");
  expect(batch).toHaveLength(31);
  expect(new Set(batch.map(row => row.section)).size).toBe(7);
  expect(new Set(batch.map(row => row.normalizedPositionsSha256)).size).toBe(31);
  for (const row of batch) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["3d"]);
    expect(item?.license).toBe("CC0-1.0");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.previewUrl).toBe(row.file);
    expect(item?.downloadUrl).toBe(row.file);
    const bytes = await readFile("public" + row.file);
    expect(bytes.subarray(0, 4).toString()).toBe("glTF");
    expect(bytes.readUInt32LE(4)).toBe(2);
    expect(bytes).toHaveLength(row.bytes);
    expect(sha(bytes)).toBe(row.sha256);
    const data = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
    expect(data.buffers[0].uri).toBeUndefined();
    expect(data.images ?? []).toHaveLength(row.embeddedImages);
    for (const img of data.images ?? []) expect(img.uri).toBeUndefined();
    expect(data.animations ?? []).toHaveLength(0);
    const result = await assetDownload(
      new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug,
    );
    expect(result.status).toBe(200);
    expect(result.headers.get("content-type")).toBe("model/gltf-binary");
    expect(sha(Buffer.from(await result.arrayBuffer()))).toBe(row.sha256);
  }
}, 40_000);
