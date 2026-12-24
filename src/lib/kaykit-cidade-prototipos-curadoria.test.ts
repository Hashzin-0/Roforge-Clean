import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-kaykit-cidade-prototipos-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";
import { fetchAssetChunk } from "./server/asset-fetch";

const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

it("verifica os ZIPs compartilhados e a singularidade das malhas KayKit", async () => {
  expect(batch.items.length).toBeGreaterThanOrEqual(16);
  expect(new Set(batch.items.map((row) => row.geometrySha256)).size).toBe(batch.items.length);
  for (const source of batch.sources) {
    const bytes = await readFile(source.path);
    expect(digest(bytes)).toBe(source.sha256);
    expect(bytes.length).toBe(source.bytes);
  }
});

for (const row of batch.items) {
  it("entrega GLB autocontido para " + row.slug, async () => {
    const entry = await getAssetEntry(row.slug);
    if (entry?.remote?.provider !== "member") throw Error("Modelo indisponível");
    expect(entry.sourceUrl).toBe(row.sourceUrl);
    expect(entry.categories).toEqual(["3d"]);
    expect(entry.license).toBe("CC0-1.0");
    expect(entry.remote).toEqual(row.delivery);
    const url = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
    const d = await assetDownload(new NextRequest(url), row.slug);
    const p = await assetDownload(new NextRequest(url + "?preview=1"), row.slug);
    expect(d.status).toBe(200);
    expect(p.status).toBe(200);
    expect(d.headers.get("content-type")).toBe("model/gltf-binary");
    const bytes = Buffer.from(await d.arrayBuffer());
    const jsonBytes = bytes.readUInt32LE(12);
    expect(bytes.toString("ascii", 0, 4)).toBe("glTF");
    expect(bytes.readUInt32LE(8)).toBe(bytes.length);
    expect(digest(bytes)).toBe(row.delivery.sha256);
    expect(digest(Buffer.from(await p.arrayBuffer()))).toBe(row.delivery.sha256);
    const doc = JSON.parse(bytes.subarray(20, 20 + jsonBytes).toString()) as {
      images: Array<{ mimeType: string; uri?: string; bufferView: number }>;
      bufferViews: Array<{ byteOffset: number; byteLength: number }>;
    };
    for (const image of doc.images) {
      expect(image.uri).toBeUndefined();
      expect(image.mimeType).toBe("image/png");
      const view = doc.bufferViews[image.bufferView];
      const start = 28 + jsonBytes + view.byteOffset;
      expect(Object.values(row.textures)).toContain(digest(bytes.subarray(start, start + view.byteLength)));
    }
    const chunk = await fetchAssetChunk(entry, 0);
    expect(chunk.sha256).toBe(row.delivery.sha256);
    expect(digest(Buffer.from(chunk.data, "base64"))).toBe(digest(bytes.subarray(0, chunk.bytes)));
  });
}
