import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-oga-vfx-chuva-calor-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";
import { fetchAssetChunk } from "./server/asset-fetch";

const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

it("valida as nove famílias de VFX, com 108 quadros agrupados", async () => {
  expect(batch.items).toHaveLength(9);
  expect(batch.items.reduce((count, item) => count + item.frameCount, 0)).toBe(108);
  expect(new Set(batch.items.map((item) => item.rgbaSha256)).size).toBe(9);
  for (const pack of batch.packs) {
    const bytes = await readFile(pack.path);
    expect(digest(bytes)).toBe(pack.sha256);
    expect(bytes).toHaveLength(pack.bytes);
  }
});

for (const row of batch.items) {
  it("entrega a folha e a atribuição de " + row.slug, async () => {
    const entry = await getAssetEntry(row.slug);
    if (entry?.remote?.provider !== "member") throw Error("VFX indisponível");
    expect(entry.remote).toEqual(row.delivery);
    expect(entry.sourceUrl).toBe(row.sourceUrl);
    expect(entry.categories).toEqual(["vfx"]);
    expect(entry.license).toBe("CC0-1.0");
    const preview = await readFile(row.previewPath);
    expect(digest(preview)).toBe(row.previewSha256);
    expect([preview.readUInt32BE(16), preview.readUInt32BE(20)]).toEqual([row.frameSize * row.frameCount, row.frameSize]);
    const res = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/zip");
    const zip = Buffer.from(await res.arrayBuffer());
    expect(digest(zip)).toBe(row.delivery.sha256);
    expect(zip.includes(Buffer.from(row.sheet))).toBe(true);
    expect(zip.includes(Buffer.from("ORIGEM-E-USO.txt"))).toBe(true);
    const chunk = await fetchAssetChunk(entry, 0);
    expect(chunk.sha256).toBe(row.delivery.sha256);
    expect(digest(Buffer.from(chunk.data, "base64"))).toBe(digest(zip.subarray(0, chunk.bytes)));
  });
}
