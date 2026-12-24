import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-usgs-fundos-ecossistemas-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const digest = (input: Buffer) => createHash("sha256").update(input).digest("hex");

function baselineDimensions(jpeg: Buffer): [number, number] {
  if (jpeg.readUInt16BE(0) !== 0xffd8) throw Error("JPEG esperado");
  let offset = 2;
  while (offset + 9 < jpeg.length && jpeg[offset] === 0xff) {
    const marker = jpeg[offset + 1];
    if (marker === 0xc0) return [jpeg.readUInt16BE(offset + 7), jpeg.readUInt16BE(offset + 5)];
    if (marker === 0xda) break;
    const len = jpeg.readUInt16BE(offset + 2);
    if (len < 2) throw Error("Segmento inválido");
    offset += 2 + len;
  }
  throw Error("SOF não encontrado");
}

it("registra sete ecossistemas com licença por fotografia e sem versões duplicadas", () => {
  expect(batch.items).toHaveLength(7);
  expect(new Set(batch.items.map((row) => row.originalSha256)).size).toBe(7);
  expect(new Set(batch.items.map((row) => row.theme)).size).toBe(7);
  expect(batch.visualScreen.pairwiseHammingMin).toBeGreaterThan(60);
});

for (const row of batch.items) {
  it("entrega a capa 16:9 com crédito: " + row.slug, async () => {
    const entry = await getAssetEntry(row.slug);
    expect(entry?.license).toBe(row.license);
    expect(row.sourceUsage).toBe("Public Domain.");
    expect(entry?.sourceUrl).toBe(row.sourceUrl);
    expect(entry?.categories).toEqual(["banners"]);
    expect(entry?.author).toBe(row.author);
    expect(entry?.downloadUrl).toBe(row.downloadUrl);
    const res = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/jpeg");
    const jpeg = Buffer.from(await res.arrayBuffer());
    expect(jpeg).toHaveLength(row.bytes);
    expect(digest(jpeg)).toBe(row.sha256);
    expect(baselineDimensions(jpeg)).toEqual([1024, 576]);
  });
}
