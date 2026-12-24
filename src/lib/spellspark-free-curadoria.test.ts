import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-spellspark-free-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("entrega seis faixas Spellspark CC0 sem contar quadros como ativos", async () => {
  const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
  expect(batch).toHaveLength(6);
  expect(new Set(batch.map(row => row.framePixelsSha256)).size).toBe(6);
  expect(batch.reduce((n, row) => n + row.layout.frameCount, 0)).toBe(58);
  for (const row of batch) {
    const entry = await getAssetEntry(row.slug);
    expect(entry?.categories).toEqual(["vfx"]);
    expect(entry?.license).toBe("CC0-1.0");
    expect(entry?.sourceUrl).toBe(row.sourceUrl);
    expect(entry?.downloadUrl).toBe(row.file);
    expect(sha(await readFile("public" + row.preview))).toBe(row.previewSha256);
    const res = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/zip");
    const b = Buffer.from(await res.arrayBuffer());
    expect(b).toHaveLength(row.bytes);
    expect(sha(b)).toBe(row.sha256);
    for (const name of ["faixa.png", "quadros.json", "LICENSE.txt", "ORIGEM.txt"]) {
      expect(b.includes(Buffer.from(name))).toBe(true);
    }
  }
}, 30000);
