import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-cethiel-hud-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

it("agrupa os estados e eixos em quatro recursos Cethiel CC0", async () => {
  expect(batch.items.map((item) => item.category)).toEqual(["ui", "ui", "ui", "ux"]);
  const parts = batch.items.flatMap((item) => item.bitmaps);
  expect(parts).toHaveLength(16);
  expect(new Set(parts.map((file) => file.rgbaSha256)).size).toBe(parts.length);
  for (const row of batch.items) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual([row.category]);
    expect(item?.sourceUrl).toBe(batch.source.url);
    expect(item?.license).toBe(batch.source.license);
    expect(item?.previewUrl).toBe("/" + row.previewPath.replace(/^public\//, ""));
    const preview = await readFile(row.previewPath);
    expect(preview.toString("hex", 0, 8)).toBe("89504e470d0a1a0a");
    expect(digest(preview)).toBe(row.previewSha256);
    expect(item?.downloadUrl).toBe(row.file);
    const res = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/zip");
    const bytes = Buffer.from(await res.arrayBuffer());
    expect(bytes).toHaveLength(row.bytes);
    expect(digest(bytes)).toBe(row.sha256);
    expect(bytes).toEqual(await readFile(row.path));
    for (const file of row.bitmaps) {
      expect(bytes.includes(Buffer.from(file.member))).toBe(true);
      expect(file.pixelRect).toEqual([0, 0, file.width, file.height]);
    }
  }
}, 30_000);
