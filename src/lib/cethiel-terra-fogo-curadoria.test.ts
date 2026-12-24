import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-cethiel-terra-fogo-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

it("entrega sete atlas animáveis com cinco quadros originais cada", async () => {
  expect(batch.items).toHaveLength(7);
  expect(batch.sources).toHaveLength(2);
  expect(new Set(batch.items.flatMap((row) => row.frames.map((frame) => frame.rgbaSha256))).size).toBe(35);
  for (const row of batch.items) {
    const entry = await getAssetEntry(row.slug);
    expect(entry?.categories).toEqual(["vfx", "animations"]);
    expect(entry?.license).toBe("CC0-1.0");
    expect(entry?.sourceUrl).toBe(row.sourceUrl);
    expect(entry?.previewUrl).toBe("/" + row.previewPath.replace(/^public\//, ""));
    expect(row.frames).toHaveLength(5);
    for (const [index, frame] of row.frames.entries()) {
      const [x, y, width, height] = frame.rect;
      expect(frame.rect).toEqual([index % 3 * (row.frameSize[0] + 4) + 2, Math.floor(index / 3) * (row.frameSize[1] + 4) + 2, ...row.frameSize]);
      expect(x + width).toBeLessThan(row.width);
      expect(y + height).toBeLessThan(row.height);
    }
    const preview = await readFile(row.previewPath);
    expect(digest(preview)).toBe(row.previewSha256);
    expect(preview.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    const url = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
    const response = await assetDownload(new NextRequest(url), row.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    const bytes = Buffer.from(await response.arrayBuffer());
    expect(bytes).toHaveLength(row.bytes);
    expect(digest(bytes)).toBe(row.sha256);
    expect(bytes).toEqual(await readFile(row.path));
  }
}, 35_000);
