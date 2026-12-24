import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-cenarios-cc0-pinturas-fotos-pixel-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

it("separa pinturas, fotografias e cenários pixel art sem contar camadas como novos itens", () => {
  expect(batch.items).toHaveLength(15);
  expect(batch.items.filter((row) => row.medium === "pintura original")).toHaveLength(7);
  expect(batch.items.filter((row) => row.medium === "fotografia autoral")).toHaveLength(5);
  expect(new Set(batch.items.map((row) => row.theme)).size).toBe(15);
  expect(batch.curation.minimumDistance).toBeGreaterThanOrEqual(62);
});

for (const row of batch.items) {
  it("oferece imagem e licença do cenário " + row.slug, async () => {
    const asset = await getAssetEntry(row.slug);
    expect(asset?.categories).toEqual(["banners"]);
    expect(asset?.author).toBe(row.author);
    expect(asset?.sourceUrl).toBe(row.sourceUrl);
    expect(asset?.license).toBe("CC0-1.0");
    expect(asset?.previewUrl).toBe(row.previewUrl);
    expect(asset?.downloadUrl).toBe(row.downloadUrl);
    expect(digest(await readFile("public" + row.previewUrl))).toBe(row.previewSha256);
    const response = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    const body = Buffer.from(await response.arrayBuffer());
    expect(body).toHaveLength(row.bytes);
    expect(digest(body)).toBe(row.sha256);
    expect(body.readUInt32LE(0)).toBe(0x04034b50);
    for (const file of Object.keys(row.memberSha256)) expect(body.includes(Buffer.from(file))).toBe(true);
  });
}
