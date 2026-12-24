import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-popiz-criaturas-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";
import { fetchAssetChunk } from "./server/asset-fetch";

const digest = (data: Buffer) => createHash("sha256").update(data).digest("hex");

it("serve quatro criaturas CC0 de Popiz com atlas e quadros separados", async () => {
  expect(batch.items).toHaveLength(4);
  expect(new Set(batch.items.flatMap((row) => row.frames.map((f) => f.rgbaSha256))).size).toBe(16);
  expect(digest(await readFile(batch.pack.path))).toBe(batch.pack.sha256);
  for (const row of batch.items) {
    const entry = await getAssetEntry(row.slug);
    if (!entry || entry.remote?.provider !== "member") throw Error("Criatura indisponível");
    expect(entry.categories).toEqual(["2d"]);
    expect(entry.sourceUrl).toBe(batch.source.url);
    expect(entry.license).toBe("CC0-1.0");
    expect(entry.remote).toEqual(row.delivery);
    expect(row.atlasSize).toEqual([256, 64]);
    expect(digest(await readFile(row.previewPath))).toBe(row.previewSha256);
    const res = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/zip");
    const zip = Buffer.from(await res.arrayBuffer());
    expect(zip.readUInt32LE(0)).toBe(0x04034b50);
    expect(digest(zip)).toBe(row.sha256);
    for (const name of ["caminhada.png", "originais/walk1.png", "originais/walk4.png"]) {
      expect(zip.includes(Buffer.from(name))).toBe(true);
    }
    const chunk = await fetchAssetChunk(entry, 0);
    expect(chunk.sha256).toBe(row.sha256);
    expect(Buffer.from(chunk.data, "base64")).toEqual(zip.subarray(0, chunk.bytes));
  }
});
