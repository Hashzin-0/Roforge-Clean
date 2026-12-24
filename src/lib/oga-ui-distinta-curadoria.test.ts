import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-oga-ui-distinta-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

it("entrega cinco famílias de UI com PNG, prévia e licença por origem", async () => {
  expect(batch.items).toHaveLength(5);
  expect(batch.sources).toHaveLength(3);
  expect(batch.items.filter((row) => row.license === "CC-BY-3.0")).toHaveLength(1);
  expect(new Set(batch.items.flatMap((row) => row.bitmaps.map((file) => file.sha256))).size).toBe(8);
  for (const row of batch.items) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["ui"]);
    expect(item?.license).toBe(row.license);
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.previewUrl).toBe("/" + row.previewPath.replace(/^public\//, ""));
    const preview = await readFile(row.previewPath);
    expect(digest(preview)).toBe(row.previewSha256);
    expect(preview.toString("hex", 0, 8)).toBe("89504e470d0a1a0a");
    if (row.sliceCenter) {
      const [x0, y0, x1, y1] = row.sliceCenter;
      expect(x0).toBeGreaterThan(0);
      expect(y0).toBeGreaterThan(0);
      expect(x0).toBeLessThan(x1);
      expect(y0).toBeLessThan(y1);
      expect(x1).toBeLessThan(row.bitmaps[0].width);
      expect(y1).toBeLessThan(row.bitmaps[0].height);
    }
    const url = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
    const result = await assetDownload(new NextRequest(url), row.slug);
    expect(result.status).toBe(200);
    expect(result.headers.get("content-type")).toBe("application/zip");
    const bytes = Buffer.from(await result.arrayBuffer());
    expect(bytes).toHaveLength(row.bytes);
    expect(digest(bytes)).toBe(row.sha256);
    expect(bytes).toEqual(await readFile(row.path));
  }
}, 30_000);
