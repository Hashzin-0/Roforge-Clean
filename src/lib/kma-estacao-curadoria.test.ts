import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-kma-estacao-pixel-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("entrega 25 famílias de arte K. M. Alexander com atribuição", async () => {
  const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");
  expect(batch.filter(row => row.category === "2d")).toHaveLength(24);
  expect(batch.filter(row => row.category === "banners")).toHaveLength(1);
  expect(new Set(batch.flatMap(row => row.parts.map(part => part.rgbaSha256))).size).toBe(29);
  for (const row of batch) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual([row.category]);
    expect(item?.license).toBe("CC-BY-4.0");
    expect(item?.author).toBe("K. M. Alexander");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.downloadUrl).toBe(row.file);
    expect(sha(await readFile("public" + row.preview))).toBe(row.previewSha256);
    const res = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/zip");
    const b = Buffer.from(await res.arrayBuffer());
    expect(b).toHaveLength(row.bytes);
    expect(sha(b)).toBe(row.sha256);
    for (const name of [...row.parts.map(part => part.filename), "CREDITOS-E-LICENCA.txt"]) {
      expect(b.includes(Buffer.from(name))).toBe(true);
    }
  }
}, 30000);
