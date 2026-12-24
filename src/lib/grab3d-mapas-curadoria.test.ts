import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-grab3d-mapas-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("serve dois mapas CC0 editáveis com prévia e dependências", async () => {
  const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
  expect(batch.map(row => [row.tilesWide, row.tilesHigh, row.collisionPolygons, row.oneWayTiles, row.pathExitTiles]))
    .toEqual([[32, 12, 49, 6, 0], [12, 8, 0, 0, 15]]);
  expect(new Set(batch.map(row => row.layoutSha256)).size).toBe(2);
  for (const row of batch) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["maps"]);
    expect(item?.license).toBe("CC0-1.0");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.downloadUrl).toBe(row.file);
    expect(item?.previewUrl).toBe(row.preview);
    expect(sha(await readFile("public" + row.preview))).toBe(row.previewSha256);
    const bytes = await readFile("public" + row.file);
    expect(bytes).toHaveLength(row.bytes);
    expect(sha(bytes)).toBe(row.sha256);
    expect(bytes.subarray(0, 2).toString()).toBe("PK");
    expect(row.parts.find(part => part.path === row.mapFilename)?.sha256).toBe(row.sourceMapSha256);
    for (const part of row.parts) {
      expect(bytes.includes(Buffer.from(part.path))).toBe(true);
    }
    const result = await assetDownload(
      new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug,
    );
    expect(result.status).toBe(200);
    expect(result.headers.get("content-type")).toBe("application/zip");
    expect(sha(Buffer.from(await result.arrayBuffer()))).toBe(row.sha256);
  }
}, 30000);
