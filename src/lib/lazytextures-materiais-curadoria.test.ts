import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-lazytextures-materiais-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

it("registra famílias PBR distintas com fonte e licença por item", async () => {
  expect(batch.items.length).toBeGreaterThanOrEqual(8);
  expect(batch.comparedCatalogMaterials).toBeGreaterThanOrEqual(282);
  expect(new Set(batch.items.map((r) => r.source.sourceApi)).size).toBe(batch.items.length);
  expect(new Set(batch.items.map((r) => r.bundle.sha256)).size).toBe(batch.items.length);
  for (const row of batch.items) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["materials"]);
    expect(item?.sourceUrl).toBe(row.source.sourceApi);
    expect(item?.author).toBe(row.author);
    expect(item?.license).toBe("CC0-1.0");
    expect(item?.previewUrl).toBe(row.preview.path);
    expect(row.licenseUrl).toBe("https://www.lazytextures.com/CC0");
    expect(Object.keys(row.files).sort()).toEqual(["Color", "Normal", "Roughness"]);
    expect(row.files.Normal.mode).toBe("RGB");
    expect(row.files.Roughness.mode).toBe("L");
    expect(Math.max(...row.outputDimensions)).toBe(384);
  }
});

it("entrega ZIPs, prévias e downloads com bytes exatos", async () => {
  for (const row of batch.items) {
    const zip = await readFile("public" + row.bundle.path);
    expect(zip.subarray(0, 4).toString("hex")).toBe("504b0304");
    expect(zip.length).toBe(row.bundle.bytes);
    expect(sha(zip)).toBe(row.bundle.sha256);
    expect(sha(await readFile("public" + row.preview.path))).toBe(row.preview.sha256);
    if (row === batch.items[0] || row === batch.items.at(-1)) {
      const req = new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download");
      const response = await assetDownload(req, row.slug);
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toBe("application/zip");
      expect(sha(Buffer.from(await response.arrayBuffer()))).toBe(row.bundle.sha256);
    }
  }
}, 30_000);
