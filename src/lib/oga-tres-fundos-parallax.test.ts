import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-oga-tres-fundos-parallax-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const digest = (b: Buffer) => createHash("sha256").update(b).digest("hex");

it("serve três cenas CC0 sem contar separadamente seus dez PNGs", async () => {
  expect(batch).toHaveLength(3);
  const layers = batch.flatMap((scene) => scene.layers);
  expect(layers).toHaveLength(10);
  expect(new Set(layers.map((layer) => layer.rgbaSha256)).size).toBe(10);
  for (const row of batch) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["banners"]);
    expect(item?.license).toBe(row.license);
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.previewUrl).toBe(row.preview);
    expect(digest(await readFile("public" + row.preview))).toBe(row.previewSha256);
    const res = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/zip");
    const zip = Buffer.from(await res.arrayBuffer());
    expect(zip.length).toBe(row.bytes);
    expect(digest(zip)).toBe(row.sha256);
    for (const layer of row.layers) expect(zip.includes(Buffer.from(layer.name))).toBe(true);
  }
});
