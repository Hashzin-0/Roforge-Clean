import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-foozle-rpg-interface-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("entrega 11 famílias de interface e ícones de Foozle", async () => {
  const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");
  expect(batch).toHaveLength(11);
  expect(batch.filter(row => row.category === "ui")).toHaveLength(8);
  const originals = batch.flatMap(row => row.members);
  expect(originals).toHaveLength(35);
  expect(new Set(originals.map(m => m.pixelSha256)).size).toBe(35);
  for (const row of batch) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual([row.category]);
    expect(item?.license).toBe("CC0-1.0");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.previewUrl).toBe(row.preview);
    expect(item?.downloadUrl).toBe(row.file);
    const zip = await readFile("public" + row.file);
    const preview = await readFile("public" + row.preview);
    expect(zip).toHaveLength(row.bytes);
    expect(sha(zip)).toBe(row.sha256);
    expect(sha(preview)).toBe(row.previewSha256);
    expect(preview.subarray(8, 12).toString()).toBe("WEBP");
    for (const name of [...row.members.map(m => m.file), "ATTRIBUTION.md", "UPSTREAM-README.txt"]) {
      expect(zip.includes(Buffer.from(name))).toBe(true);
    }
    const result = await assetDownload(
      new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug,
    );
    expect(result.status).toBe(200);
    expect(result.headers.get("content-type")).toBe("application/zip");
    expect(sha(Buffer.from(await result.arrayBuffer()))).toBe(row.sha256);
  }
}, 40_000);
