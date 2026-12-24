import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-pixelfx-folhas-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("serve 23 efeitos pixelfx animados com atlas, quadros e licenças", async () => {
  const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
  expect(batch).toHaveLength(23);
  expect(batch.reduce((sum, row) => sum + row.frames, 0)).toBe(1770);
  expect(new Set(batch.map(row => row.rgbaSha256)).size).toBe(23);
  for (const row of batch) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["vfx"]);
    expect(item?.license).toBe("MIT");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.previewUrl).toBe(row.preview);
    expect(item?.downloadUrl).toBe(row.file);
    expect(row.distinctRects).toBeGreaterThan(7);
    expect(row.parts["atlas.png"]).toBe(row.atlasSha256);
    expect(sha(await readFile("public" + row.preview))).toBe(row.previewSha256);
    const bytes = await readFile("public" + row.file);
    expect(bytes).toHaveLength(row.bytes);
    expect(sha(bytes)).toBe(row.sha256);
    expect(bytes.subarray(0, 2).toString()).toBe("PK");
    for (const name of ["atlas.png", "frames.json", "LICENSE-PIXELFX.txt", "NOTICE-PIXELFX.md", "LICENSE-PIXELEFFECTS.txt", "NOTICE-PIXELEFFECTS.md"]) {
      expect(bytes.includes(Buffer.from(name))).toBe(true);
    }
    const result = await assetDownload(
      new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug,
    );
    expect(result.status).toBe(200);
    expect(result.headers.get("content-type")).toBe("application/zip");
    expect(sha(Buffer.from(await result.arrayBuffer()))).toBe(row.sha256);
  }
}, 30000);
