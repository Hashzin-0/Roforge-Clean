import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-eso-banners-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("entrega seis banners ESO distintos com atribuição CC BY", async () => {
  const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");
  expect(batch).toHaveLength(6);
  expect(new Set(batch.map(row => row.artSha256)).size).toBe(6);
  for (const row of batch) {
    const item = await getAssetEntry(row.slug);
    expect(item?.author).toBe(row.author);
    expect(item?.categories).toEqual(["banners"]);
    expect(item?.license).toBe("CC-BY-4.0");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.previewUrl).toBe(row.preview);
    expect(item?.downloadUrl).toBe(row.file);
    const zip = await readFile("public" + row.file);
    const preview = await readFile("public" + row.preview);
    expect(sha(zip)).toBe(row.sha256);
    expect(sha(preview)).toBe(row.previewSha256);
    expect(preview.subarray(8, 12).toString()).toBe("WEBP");
    expect(zip.includes(Buffer.from("banner-1600x900.jpg"))).toBe(true);
    expect(zip.includes(Buffer.from("ATTRIBUTION.txt"))).toBe(true);
    const response = await assetDownload(
      new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug,
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    expect(sha(Buffer.from(await response.arrayBuffer()))).toBe(row.sha256);
  }
}, 30_000);
