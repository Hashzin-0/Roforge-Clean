import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-openclipart-banners-ui-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("entrega cinco novos banners CC0 vetoriais com prévias PNG", async () => {
  const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
  expect(batch).toHaveLength(5);
  expect(new Set(batch.map(row => row.rgbaSha256)).size).toBe(batch.length);
  for (const row of batch) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["banners"]);
    expect(item?.author).toBe(row.author);
    expect(item?.license).toBe("CC0-1.0");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.previewUrl).toBe(row.preview);
    expect(item?.downloadUrl).toBe(row.file);
    const png = await readFile("public" + row.preview);
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([row.width, row.height]);
    expect(sha(png)).toBe(row.previewSha256);
    const zip = await readFile("public" + row.file);
    expect(sha(zip)).toBe(row.sha256);
    for (const name of [row.slug + ".svg", row.slug + ".png", "ORIGEM.md"]) {
      expect(zip.includes(Buffer.from(name))).toBe(true);
    }
    const response = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    expect(sha(Buffer.from(await response.arrayBuffer()))).toBe(row.sha256);
  }
}, 30000);
