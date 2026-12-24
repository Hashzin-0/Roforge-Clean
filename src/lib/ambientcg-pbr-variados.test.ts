import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-ambientcg-pbr-variados-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("entrega doze materiais ambientCG CC0 com mapas PBR compactos", async () => {
  const sha = (buffer: Buffer) => createHash("sha256").update(buffer).digest("hex");
  expect(batch).toHaveLength(12);
  expect(new Set(batch.map(row => row.colorPixelSha256)).size).toBe(12);
  for (const row of batch) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["materials"]);
    expect(item?.license).toBe("CC0-1.0");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.downloadUrl).toBe(row.file);
    expect(item?.previewUrl).toBe(row.preview);
    const zip = await readFile("public" + row.file);
    const preview = await readFile("public" + row.preview);
    expect(zip).toHaveLength(row.bytes);
    expect(sha(zip)).toBe(row.sha256);
    expect(sha(preview)).toBe(row.previewSha256);
    expect(preview.subarray(8, 12).toString()).toBe("WEBP");
    for (const name of ["Color.png", "NormalGL.png", "Roughness.png", "ATTRIBUTION.txt"]) {
      expect(zip.includes(Buffer.from(name))).toBe(true);
    }
    expect(zip.includes(Buffer.from("NormalDX"))).toBe(false);
    const res = await assetDownload(
      new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug,
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/zip");
    expect(sha(Buffer.from(await res.arrayBuffer()))).toBe(row.sha256);
  }
}, 40_000);
