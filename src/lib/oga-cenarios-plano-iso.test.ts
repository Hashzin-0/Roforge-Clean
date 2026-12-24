import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-oga-cenarios-plano-iso-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";
import { fetchAssetChunk } from "./server/asset-fetch";

const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

it("serve 14 recursos 2D licenciados com a proveniência e dimensões catalogadas", async () => {
  expect(batch.items).toHaveLength(14);
  expect(new Set(batch.items.map((row) => row.rgbaSha256)).size).toBe(14);
  expect(batch.items.filter((row) => row.license === "CC-BY-3.0")).toHaveLength(7);
  for (const pack of batch.packs) {
    const bytes = await readFile(pack.path);
    expect(bytes).toHaveLength(pack.bytes);
    expect(digest(bytes)).toBe(pack.sha256);
  }
  for (const row of batch.items) {
    const entry = await getAssetEntry(row.slug);
    if (entry?.remote?.provider !== "member") throw Error("PNG não encontrado");
    expect(entry.categories).toEqual(["2d"]);
    expect(entry.license).toBe(row.license);
    expect(entry.sourceUrl).toBe(row.sourceUrl);
    expect(entry.remote).toEqual(row.delivery);
    const url = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
    const preview = await assetDownload(new NextRequest(url + "?preview=1"), row.slug);
    const download = await assetDownload(new NextRequest(url), row.slug);
    expect(preview.status).toBe(200);
    expect(download.status).toBe(200);
    expect(download.headers.get("content-type")).toBe("image/png");
    expect(download.headers.get("content-disposition")).toMatch(/^attachment/);
    expect(preview.headers.get("content-disposition")).toMatch(/^inline/);
    const png = Buffer.from(await download.arrayBuffer());
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual(row.dimensions);
    expect(png.includes(Buffer.from(row.author))).toBe(true);
    expect(png.includes(Buffer.from(row.sourceUrl))).toBe(true);
    if (row.license === "CC-BY-3.0") {
      expect(png.includes(Buffer.from("https://creativecommons.org/licenses/by/3.0/"))).toBe(true);
    }
    expect(digest(png)).toBe(row.delivery.sha256);
    expect(Buffer.from(await preview.arrayBuffer())).toEqual(png);
    const parts: Buffer[] = [];
    let offset: number | null = 0;
    let seen = 0;
    while (offset !== null) {
      const chunk = await fetchAssetChunk(entry, offset);
      expect(chunk.sha256).toBe(row.delivery.sha256);
      const bytes = Buffer.from(chunk.data, "base64");
      expect(bytes.length).toBeGreaterThan(0);
      parts.push(bytes);
      seen += bytes.length;
      expect(seen).toBeLessThanOrEqual(png.length);
      if (chunk.nextOffset !== null) expect(chunk.nextOffset).toBe(seen);
      offset = chunk.nextOffset;
    }
    expect(Buffer.concat(parts)).toEqual(png);
  }
}, 35_000);
