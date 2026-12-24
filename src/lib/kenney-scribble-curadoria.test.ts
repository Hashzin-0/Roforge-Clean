import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-kenney-scribble-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("entrega sprites Scribble distintos, em PNG, sem arquivos de projeto", async () => {
  const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
  expect(batch).toHaveLength(24);
  expect(new Set(batch.map(row => row.theme)).size).toBe(5);
  expect(new Set(batch.map(row => row.normalizedRgbaSha256)).size).toBe(batch.length);
  for (const row of batch) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["2d"]);
    expect(item?.author).toBe("Kenney");
    expect(item?.license).toBe("CC0-1.0");
    expect(item?.previewUrl).toBe(row.file);
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.downloadUrl).toBe(row.file);
    const png = await readFile("public" + row.file);
    expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([row.width, row.height]);
    expect(sha(png)).toBe(row.sha256);
    const response = await assetDownload(
      new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug,
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/png");
    expect(sha(Buffer.from(await response.arrayBuffer()))).toBe(row.sha256);
  }
}, 30000);
