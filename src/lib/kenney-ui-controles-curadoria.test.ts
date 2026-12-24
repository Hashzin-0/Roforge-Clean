import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-kenney-ui-controles-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("entrega 14 conjuntos de UI e controles Kenney sem contar variantes", async () => {
  const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
  expect(batch.filter(row => row.category === "ui")).toHaveLength(10);
  expect(batch.filter(row => row.category === "ux")).toHaveLength(4);
  const parts = batch.flatMap(row => row.parts);
  expect(parts).toHaveLength(47);
  expect(new Set(parts.map(part => part.rgbaSha256)).size).toBe(47);
  for (const row of batch) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual([row.category]);
    expect(item?.license).toBe("CC0-1.0");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.previewUrl).toBe(row.preview);
    expect(item?.downloadUrl).toBe(row.file);
    expect(sha(await readFile("public" + row.preview))).toBe(row.previewSha256);
    const bytes = await readFile("public" + row.file);
    expect(bytes).toHaveLength(row.bytes);
    expect(sha(bytes)).toBe(row.sha256);
    expect(bytes.subarray(0, 2).toString()).toBe("PK");
    for (const name of [...row.parts.map(part => part.filename), "ORIGEM-E-LICENCA.txt"]) {
      expect(bytes.includes(Buffer.from(name))).toBe(true);
    }
    const result = await assetDownload(
      new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug,
    );
    expect(result.status).toBe(200);
    expect(result.headers.get("content-type")).toBe("application/zip");
    expect(sha(Buffer.from(await result.arrayBuffer()))).toBe(row.sha256);
  }
}, 30000);
