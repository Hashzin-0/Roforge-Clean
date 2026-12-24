import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-fundos-jogos-diversos-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const digest = (data: Buffer) => createHash("sha256").update(data).digest("hex");

it("mantém 25 cenários distintos, com 42 camadas não contabilizadas como itens", async () => {
  expect(batch.items.filter((item) => item.sourceGroup === "sparklin")).toHaveLength(21);
  expect(batch.items.filter((item) => item.sourceGroup === "gameart2d")).toHaveLength(2);
  expect(batch.items.filter((item) => item.sourceGroup === "vircon")).toHaveLength(2);
  expect(batch.items.reduce((sum, item) => sum + item.layerCount, 0)).toBe(42);
  expect(new Set(batch.items.map((item) => item.previewSha256)).size).toBe(25);
  for (const pack of batch.packs) {
    const data = await readFile(pack.path);
    expect(data).toHaveLength(pack.bytes);
    expect(digest(data)).toBe(pack.sha256);
  }
});

for (const row of batch.items) {
  it("entrega o cenário com licença, origem e PNG íntegros: " + row.slug, async () => {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["banners"]);
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.author).toBe(row.author);
    expect(item?.license).toBe(row.license);
    expect(item?.remote).toEqual(row.delivery);
    if (!item?.previewUrl) throw new Error("Sem PNG de prévia");
    const preview = await readFile("public" + item.previewUrl);
    expect(digest(preview)).toBe(row.previewSha256);
    expect([preview.readUInt32BE(16), preview.readUInt32BE(20)]).toEqual([row.width, row.height]);
    const url = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
    const response = await assetDownload(new NextRequest(url), row.slug);
    expect(response.status).toBe(200);
    const zip = row.layerCount > 0;
    expect(response.headers.get("content-type")).toBe(zip ? "application/zip" : "image/png");
    const result = Buffer.from(await response.arrayBuffer());
    expect(result).toHaveLength(row.bytes);
    expect(digest(result)).toBe(row.sha256);
    if (zip) {
      expect(result.readUInt32LE(0)).toBe(0x04034b50);
      for (const n of Object.keys(row.memberSha256)) expect(result.includes(Buffer.from(n))).toBe(true);
    } else {
      expect(digest(result)).toBe(row.previewSha256);
    }
  });
}
