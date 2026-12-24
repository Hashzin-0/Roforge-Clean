import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-polyhaven-pbr-diversos-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

it("entrega dez materiais CC0 Poly Haven com três mapas compactos", async () => {
  expect(batch.items).toHaveLength(10);
  expect(new Set(batch.items.map((row) => row.maps.color.sourceSha256)).size).toBe(10);
  for (const row of batch.items) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["materials"]);
    expect(item?.license).toBe("CC0-1.0");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.previewUrl).toBe("/" + row.previewPath.replace(/^public\//, ""));
    expect(digest(await readFile(row.previewPath))).toBe(row.previewSha256);
    expect(Object.keys(row.maps).sort()).toEqual(["color", "normal", "roughness"]);
    for (const map of Object.values(row.maps)) {
      expect(Math.max(...map.size)).toBe(batch.resolution);
      expect(map.sourceUrl).toMatch(/^https:\/\/dl\.polyhaven\.org\/file\/ph-assets\//);
    }
    expect(row.maps.normal.mode).toBe("RGB");
    expect(row.maps.roughness.mode).toBe("L");
    const url = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
    const response = await assetDownload(new NextRequest(url), row.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    const zip = Buffer.from(await response.arrayBuffer());
    expect(zip).toHaveLength(row.bytes);
    expect(digest(zip)).toBe(row.sha256);
    expect(zip).toEqual(await readFile(row.path));
    for (const name of ["Color.png", "NormalGL.png", "Roughness.png", "LEIA-ME.txt"]) {
      expect(zip.includes(Buffer.from(name))).toBe(true);
    }
  }
}, 35_000);
