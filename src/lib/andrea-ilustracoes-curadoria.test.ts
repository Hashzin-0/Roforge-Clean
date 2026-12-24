import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-andrea-ilustracoes-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("preserva e entrega 40 recursos originais CC0 de Andrea", async () => {
  const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
  expect(batch).toHaveLength(40);
  expect(Object.fromEntries(["2d", "icons", "ui", "animations"].map(
    category => [category, batch.filter(row => row.category === category).length],
  ))).toEqual({ "2d": 31, icons: 7, ui: 1, animations: 1 });
  const parts = batch.flatMap(row => row.parts);
  expect(new Set(parts.map(part => part.rgbaSha256)).size).toBe(parts.length);

  for (const row of batch) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual([row.category]);
    expect(item?.license).toBe("CC0-1.0");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.previewUrl).toBe(row.preview);
    expect(item?.downloadUrl).toBe(row.file);
    expect(sha(await readFile("public" + row.preview))).toBe(row.previewSha256);
    const media = await readFile("public" + row.file);
    expect(media).toHaveLength(row.bytes);
    expect(sha(media)).toBe(row.sha256);
    const isZip = row.file.endsWith(".zip");
    if (isZip) {
      expect(media.subarray(0, 2).toString()).toBe("PK");
      expect(media.includes(Buffer.from("LICENSE.txt"))).toBe(true);
      expect(media.includes(Buffer.from("ORIGEM.txt"))).toBe(true);
    } else {
      expect(row.parts).toHaveLength(1);
      expect(row.parts[0].sha256).toBe(row.sha256);
    }
    const result = await assetDownload(
      new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug,
    );
    expect(result.status).toBe(200);
    expect(result.headers.get("content-type")).toBe(isZip ? "application/zip" : "image/png");
    expect(sha(Buffer.from(await result.arrayBuffer()))).toBe(row.sha256);
  }
}, 30000);
