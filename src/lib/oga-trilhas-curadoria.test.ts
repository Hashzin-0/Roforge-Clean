import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-oga-trilhas-multiautor-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("entrega oito trilhas completas CC0 de quatro autores", async () => {
  const hash = (b: Buffer) => createHash("sha256").update(b).digest("hex");
  expect(batch).toHaveLength(8);
  expect(new Set(batch.map(row => row.author)).size).toBe(4);
  expect(new Set(batch.map(row => row.sourceSha256)).size).toBe(8);
  for (const row of batch) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["music"]);
    expect(item?.license).toBe("CC0-1.0");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.downloadUrl).toBe(row.file);
    expect(item?.previewUrl).toBe(row.file);
    expect(row.wholeTrack).toBe(true);
    const file = await readFile("public" + row.file);
    expect(file.subarray(0, 4).toString()).toBe("OggS");
    expect(hash(file)).toBe(row.sha256);
    const res = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("audio/ogg");
    const bytes = Buffer.from(await res.arrayBuffer());
    expect(bytes).toHaveLength(row.bytes);
    expect(hash(bytes)).toBe(row.sha256);
  }
}, 30000);
