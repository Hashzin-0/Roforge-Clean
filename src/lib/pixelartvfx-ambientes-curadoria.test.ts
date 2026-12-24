import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-pixelartvfx-sfx-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";
import { fetchAssetChunk } from "./server/asset-fetch";

const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

it("rastreia treze efeitos únicos em um ZIP CC0, sem contar variações", async () => {
  expect(batch.items).toHaveLength(13);
  expect(new Set(batch.items.map((row) => row.pcmMono22050Sha256)).size).toBe(13);
  expect(batch.source.license).toBe("CC0-1.0");
  for (const pack of [batch.pack]) {
    const data = await readFile(pack.path);
    expect(data).toHaveLength(pack.bytes);
    expect(digest(data)).toBe(pack.sha256);
  }
});

for (const row of batch.items) {
  it("entrega o OGG original: " + row.slug, async () => {
    const item = await getAssetEntry(row.slug);
    if (item?.remote?.provider !== "member") throw new Error("OGG não catalogado");
    expect(item.remote).toEqual(row.delivery);
    expect(item.categories).toEqual(["sfx"]);
    expect(item.license).toBe(batch.source.license);
    expect(item.sourceUrl).toBe(batch.source.sourceUrl);
    const url = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
    for (const preview of [true, false]) {
      const request = new NextRequest(url + (preview ? "?preview=1" : ""));
      const response = await assetDownload(request, row.slug);
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toBe("audio/ogg");
      expect(response.headers.get("content-disposition")).toMatch(preview ? /^inline/ : /^attachment/);
      const bytes = Buffer.from(await response.arrayBuffer());
      expect(bytes).toHaveLength(row.delivery.bytes);
      expect(bytes.toString("ascii", 0, 4)).toBe("OggS");
      expect(digest(bytes)).toBe(row.originalSha256);
    }
    const digestChunks = createHash("sha256");
    let offset: number | null = 0;
    let size = 0;
    while (offset !== null) {
      const chunk: Awaited<ReturnType<typeof fetchAssetChunk>> = await fetchAssetChunk(item, offset);
      expect(chunk.sha256).toBe(row.originalSha256);
      const data = Buffer.from(chunk.data, "base64");
      expect(data.length).toBeGreaterThan(0);
      digestChunks.update(data);
      size += data.length;
      expect(size).toBeLessThanOrEqual(row.delivery.bytes);
      if (chunk.nextOffset !== null) expect(chunk.nextOffset).toBe(size);
      offset = chunk.nextOffset;
    }
    expect(size).toBe(row.delivery.bytes);
    expect(digestChunks.digest("hex")).toBe(row.originalSha256);
  });
}
