import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-drummyfish-sprites-tiles-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sourceByKey = new Map(Object.entries(batch.sources));

it("catalogou 26 famílias de sprites e tiles sem contar quadros ou paletas", () => {
  expect(batch.items.filter((row) => row.sourceKey === "ardu")).toHaveLength(9);
  expect(batch.items.filter((row) => row.sourceKey === "universal")).toHaveLength(17);
  expect(new Set(batch.items.map((row) => row.pixelVariantSignature)).size).toBe(26);
  expect(new Set(batch.items.map((row) => row.theme)).size).toBe(7);
});

for (const row of batch.items) {
  it("entrega recorte com autoria e geometria documentadas: " + row.slug, async () => {
    const source = sourceByKey.get(row.sourceKey);
    if (!source) throw new Error("Fonte ausente");
    const dimensions = [row.originalCropBox[2] - row.originalCropBox[0], row.originalCropBox[3] - row.originalCropBox[1]];
    expect(dimensions).toEqual([row.outputWidth, row.outputHeight]);
    expect(row.originalCropBox.every((px) => px % source.sourceCellPixels === 0)).toBe(true);
    const entry = await getAssetEntry(row.slug);
    expect(entry?.author).toBe("Drummyfish");
    expect(entry?.license).toBe("CC0-1.0");
    expect(entry?.sourceUrl).toBe(source.sourceUrl);
    expect(entry?.categories).toEqual(["2d"]);
    expect(entry?.downloadUrl).toBe(row.downloadUrl);
    const url = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
    const response = await assetDownload(new NextRequest(url), row.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/png");
    const png = Buffer.from(await response.arrayBuffer());
    expect(png).toHaveLength(row.bytes);
    expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual(dimensions);
    expect(createHash("sha256").update(png).digest("hex")).toBe(row.sha256);
  });
}
