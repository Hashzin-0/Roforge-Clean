import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-usgs-fundos-ecossistemas-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("registra sete ecossistemas com licença por fotografia e sem versões duplicadas", () => {
  expect(batch.items).toHaveLength(7);
  expect(new Set(batch.items.map((row) => row.originalSha256)).size).toBe(7);
  expect(new Set(batch.items.map((row) => row.theme)).size).toBe(7);
  expect(batch.visualScreen.pairwiseHammingMin).toBeGreaterThan(60);
});

for (const row of batch.items) {
  it("mantém a procedência da fotografia, sem oferta como asset: " + row.slug, async () => {
    expect(row.sourceUsage).toBe("Public Domain.");
    expect(await getAssetEntry(row.slug)).toBeNull();
    const res = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(res.status).toBe(404);
  });
}
