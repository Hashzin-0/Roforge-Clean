import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-kenney-1bit-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";
import { fetchAssetChunk } from "./server/asset-fetch";

const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

it("entrega 59 azulejos distintos do atlas CC0 como PNGs 16×16", async () => {
  expect(batch.items).toHaveLength(59);
  expect(batch.items.filter((r) => r.category === "2d")).toHaveLength(30);
  expect(batch.items.filter((r) => r.category === "icons")).toHaveLength(29);
  expect(new Set(batch.items.map((r) => r.normalizedSilhouetteSha256)).size).toBe(59);
  for (const pack of batch.packs) {
    const bytes = await readFile(pack.path);
    expect(bytes).toHaveLength(pack.bytes);
    expect(digest(bytes)).toBe(pack.sha256);
  }

  for (const row of batch.items) {
    const entry = await getAssetEntry(row.slug);
    if (entry?.remote?.provider !== "member") throw Error("Azulejo indisponível");
    expect(entry.categories).toEqual([row.category]);
    expect(entry.license).toBe(batch.source.license);
    expect(entry.sourceUrl).toBe(batch.source.url);
    expect(entry.remote).toEqual(row.delivery);
    expect(row.pixelRect).toEqual([row.column * 16, row.row * 16, 16, 16]);
    const url = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
    const preview = await assetDownload(new NextRequest(url + "?preview=1"), row.slug);
    const download = await assetDownload(new NextRequest(url), row.slug);
    expect(preview.status).toBe(200);
    expect(download.status).toBe(200);
    expect(download.headers.get("content-type")).toBe("image/png");
    expect(download.headers.get("content-disposition")).toMatch(/^attachment/);
    expect(preview.headers.get("content-disposition")).toMatch(/^inline/);
    const png = Buffer.from(await download.arrayBuffer());
    expect(png.readUInt32BE(16)).toBe(16);
    expect(png.readUInt32BE(20)).toBe(16);
    expect(digest(png)).toBe(row.delivery.sha256);
    expect(Buffer.from(await preview.arrayBuffer())).toEqual(png);
    const chunk = await fetchAssetChunk(entry, 0);
    expect(chunk.nextOffset).toBeNull();
    expect(chunk.sha256).toBe(row.delivery.sha256);
    expect(Buffer.from(chunk.data, "base64")).toEqual(png);
  }
}, 35_000);
