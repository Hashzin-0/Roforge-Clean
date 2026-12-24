import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import data from "../../assets/curadoria-producao-eventos-3d-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";
import { fetchAssetChunk } from "./server/asset-fetch";

const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

it("mantém 20 props de corrida e 8 modelos musicais em ZIPs com créditos", async () => {
  expect(data.items).toHaveLength(28);
  expect(data.items.filter((x) => x.group === "race")).toHaveLength(20);
  expect(data.items.filter((x) => x.group === "music")).toHaveLength(8);
  expect(new Set(data.items.map((x) => x.geometrySha256)).size).toBe(28);
  expect(new Set(data.items.map((x) => x.normalizedShapeSha256)).size).toBe(28);
  expect(data.packs).toHaveLength(3);
  for (const p of data.packs) {
    const bytes = await readFile(p.path);
    expect(bytes).toHaveLength(p.bytes);
    expect(p.bytes).toBeLessThan(4_000_000);
    expect(sha(bytes)).toBe(p.sha256);
    expect(bytes.includes(Buffer.from("CREDITS.txt"))).toBe(true);
  }
});

for (const row of data.items) {
  it("serve o GLB original e licenciado de " + row.slug, async () => {
    expect(row.nearestSilhouette.similarity).toBeLessThan(0.8);
    expect(row.triangleCount).toBeGreaterThan(0);
    expect(row.maxTrianglesPerPrimitive).toBeLessThanOrEqual(20_000);
    const entry = await getAssetEntry(row.slug);
    if (entry?.remote?.provider !== "member") throw Error("GLB sem entrega");
    expect(entry.categories).toEqual(["3d"]);
    expect(entry.sourceUrl).toBe(row.sourceUrl);
    expect(entry.author).toBe(row.author);
    expect(entry.license).toBe(row.license);
    expect(entry.remote).toEqual(row.delivery);
    const url = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
    for (const preview of [false, true]) {
      const r = await assetDownload(new NextRequest(url + (preview ? "?preview=1" : "")), row.slug);
      expect(r.status).toBe(200);
      expect(r.headers.get("content-type")).toBe("model/gltf-binary");
      const bytes = Buffer.from(await r.arrayBuffer());
      expect(bytes.subarray(0, 4).toString()).toBe("glTF");
      expect(bytes.readUInt32LE(8)).toBe(bytes.length);
      expect(bytes).toHaveLength(row.delivery.bytes);
      expect(sha(bytes)).toBe(row.sourceSha256);
      const h = createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
      if (row.sourceGitBlob) expect(h).toBe(row.sourceGitBlob);
      const jsonBytes = bytes.readUInt32LE(12);
      const metadata = JSON.parse(bytes.subarray(20, 20 + jsonBytes).toString()) as {
        asset: { copyright?: string; extras?: {licenseUrl?: string} };
        animations?: unknown[];
        images?: Array<{uri?: string; bufferView: number}>;
        bufferViews: Array<{byteOffset?: number; byteLength: number}>;
      };
      expect(metadata.animations?.length ?? 0).toBe(row.animations);
      if (row.group === "music") {
        expect(metadata.asset.copyright).toContain("vinish.dev");
        expect(metadata.asset.extras?.licenseUrl).toBe(row.licenseUrl);
      }
      const images = (metadata.images ?? []).map((m) => {
        expect(m.uri).toBeUndefined();
        const v = metadata.bufferViews[m.bufferView];
        const begin = 28 + jsonBytes + (v.byteOffset ?? 0);
        return sha(bytes.subarray(begin, begin + v.byteLength));
      });
      expect(images.sort()).toEqual(row.embeddedImages.map((m) => m.sha256).sort());
    }
    const chunk = await fetchAssetChunk(entry, 0);
    expect(chunk.sha256).toBe(row.sourceSha256);
  });
}
