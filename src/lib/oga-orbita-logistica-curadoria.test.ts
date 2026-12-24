import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-oga-orbita-logistica-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("separa os três sprites dos cinco ícones sem contar vistas ou variantes", () => {
  expect(batch.items.filter((row) => row.category === "2d")).toHaveLength(3);
  expect(batch.items.filter((row) => row.category === "icons")).toHaveLength(5);
  expect(new Set(batch.items.map((row) => row.sha256)).size).toBe(8);
});

for (const row of batch.items) {
  it("entrega o PNG na resolução documentada: " + row.slug, async () => {
    const item = await getAssetEntry(row.slug);
    const source = batch.sources[row.sourceKey as keyof typeof batch.sources];
    expect(source).toBeDefined();
    expect(item?.license).toBe(source.license);
    expect(item?.sourceUrl).toBe(source.sourceUrl);
    expect(item?.downloadUrl).toBe(row.downloadUrl);
    expect(item?.categories).toEqual([row.category]);
    const url = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
    const result = await assetDownload(new NextRequest(url), row.slug);
    expect(result.status).toBe(200);
    expect(result.headers.get("content-type")).toBe("image/png");
    const png = Buffer.from(await result.arrayBuffer());
    expect(png).toHaveLength(row.bytes);
    expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(png.readUInt32BE(16)).toBe(row.width);
    expect(png.readUInt32BE(20)).toBe(row.height);
    expect(createHash("sha256").update(png).digest("hex")).toBe(row.sha256);
    if (row.transform === "original sem alteração") expect(row.sha256).toBe(source.originalSha256);
  });
}
