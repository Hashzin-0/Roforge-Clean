import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-modkit-industrial-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("entrega 17 GLBs estáticos CC0 como na origem", async () => {
  const sha = (data: Buffer) => createHash("sha256").update(data).digest("hex");
  expect(batch).toHaveLength(17);
  expect(new Set(batch.map(row => row.shapeSha256)).size).toBe(17);
  for (const row of batch) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["3d"]);
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.license).toBe("CC0-1.0");
    expect(item?.downloadUrl).toBe(row.file);
    const bytes = await readFile("public" + row.file);
    expect(bytes.subarray(0, 4).toString()).toBe("glTF");
    expect(bytes.readUInt32LE(4)).toBe(2);
    expect(bytes.readUInt32LE(8)).toBe(row.bytes);
    expect(sha(bytes)).toBe(row.sourceSha256);
    const result = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(result.status).toBe(200);
    expect(result.headers.get("content-type")).toBe("model/gltf-binary");
    expect(sha(Buffer.from(await result.arrayBuffer()))).toBe(row.sha256);
  }
}, 30000);
