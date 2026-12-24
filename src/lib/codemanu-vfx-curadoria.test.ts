import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-codemanu-vfx-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("entrega treze efeitos CodeManu com atlas e créditos CC BY", async () => {
  const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");
  expect(batch).toHaveLength(13);
  expect(batch.reduce((n, row) => n + row.layout.frameCount, 0)).toBe(400);
  expect(new Set(batch.map(row => row.framePixelsSha256)).size).toBe(13);
  for (const row of batch) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["vfx"]);
    expect(item?.license).toBe("CC-BY-4.0");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.previewUrl).toBe(row.preview);
    expect(item?.downloadUrl).toBe(row.file);
    const zip = await readFile("public" + row.file);
    const preview = await readFile("public" + row.preview);
    expect(zip).toHaveLength(row.bytes);
    expect(sha(zip)).toBe(row.sha256);
    expect(sha(preview)).toBe(row.previewSha256);
    expect(preview.subarray(8, 12).toString()).toBe("WEBP");
    expect(preview.includes(Buffer.from("ANIM"))).toBe(true);
    for (const name of ["original.png", "compact-128.png", "frame-layout.json", "ATTRIBUTION.txt"]) {
      expect(zip.includes(Buffer.from(name))).toBe(true);
    }
    const result = await assetDownload(
      new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug,
    );
    expect(result.status).toBe(200);
    expect(result.headers.get("content-type")).toBe("application/zip");
    expect(sha(Buffer.from(await result.arrayBuffer()))).toBe(row.sha256);
  }
}, 40_000);
