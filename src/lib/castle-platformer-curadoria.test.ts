import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-castle-platformer-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("entrega quatro mapas TMX distintos com atlas e licenças", async () => {
  const hash = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
  expect(batch.map(row => [row.tilesWide, row.tilesHigh])).toEqual([[112, 56], [130, 49], [31, 100], [120, 33]]);
  expect(new Set(batch.map(row => row.layoutSha256)).size).toBe(4);
  for (const row of batch) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["maps"]);
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.license).toBe("MIT");
    expect(row.atlasLicense).toBe("CC0-1.0");
    expect(item?.previewUrl).toBe(row.preview);
    expect(item?.downloadUrl).toBe(row.file);
    expect(hash(await readFile("public" + row.preview))).toBe(row.previewSha256);
    expect(row.parts.find(part => part.path === row.mapFilename)?.sha256).toBe(row.sourceMapSha256);
    const archive = await readFile("public" + row.file);
    expect(hash(archive)).toBe(row.sha256);
    expect(archive).toHaveLength(row.bytes);
    for (const name of [row.mapFilename, "metatilesets/castle_platformer.png", "LICENSE.txt", "CREDITOS-Jetrel.txt", "CREDITOS-qubodup.txt"]) {
      expect(archive.includes(Buffer.from(name))).toBe(true);
    }
    const response = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    expect(hash(Buffer.from(await response.arrayBuffer()))).toBe(row.sha256);
  }
}, 30000);
