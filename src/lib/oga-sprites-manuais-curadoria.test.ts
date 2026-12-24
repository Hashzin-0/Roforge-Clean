import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import manifest from "../../assets/curadoria-oga-sprites-manuais-2014-2016-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const digest = (data: Buffer) => createHash("sha256").update(data).digest("hex");

it("conta onze famílias CC0, não as 78 imagens ou suas variantes", () => {
  expect(manifest.filter((row) => row.category === "2d")).toHaveLength(6);
  expect(manifest.filter((row) => row.category === "icons")).toHaveLength(5);
  expect(manifest.reduce((sum, row) => sum + row.pngFiles, 0)).toBe(78);
  expect(new Set(manifest.map((row) => row.previewSha256)).size).toBe(11);
});

for (const row of manifest) {
  it("serve os PNGs de " + row.slug + " com a proveniência registrada", async () => {
    const entry = await getAssetEntry(row.slug);
    expect(entry?.format).toBe(row.file.endsWith(".zip") ? "ZIP" : "PNG");
    expect(entry?.categories).toEqual([row.category]);
    expect(entry?.sourceUrl).toBe(row.sourceUrl);
    expect(entry?.author).toBe(row.author);
    expect(entry?.license).toBe("CC0-1.0");
    expect(entry?.previewUrl).toBe(row.preview);
    expect(entry?.downloadUrl).toBe(row.file);
    const png = await readFile("public" + row.preview);
    expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(png.readUInt32BE(16)).toBe(row.width);
    expect(png.readUInt32BE(20)).toBe(row.height);
    expect(digest(png)).toBe(row.previewSha256);
    const response = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe(row.file.endsWith(".zip") ? "application/zip" : "image/png");
    const download = Buffer.from(await response.arrayBuffer());
    expect(download).toHaveLength(row.bytes);
    expect(digest(download)).toBe(row.sha256);
    if (row.file.endsWith(".zip")) {
      expect(download.readUInt32LE(0)).toBe(0x04034b50);
      for (const name of Object.keys(row.memberSha256)) expect(download.includes(Buffer.from(name))).toBe(true);
    }
  });
}
