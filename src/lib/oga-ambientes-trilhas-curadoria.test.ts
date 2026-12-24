import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-oga-ambientes-trilhas-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("entrega cinco ambientes e quatro trilhas completas CC0", async () => {
  const hash = (b: Buffer) => createHash("sha256").update(b).digest("hex");
  expect(batch).toHaveLength(9);
  expect(batch.filter(row => row.category==="sfx")).toHaveLength(5);
  expect(batch.filter(row => row.category==="music")).toHaveLength(4);
  expect(new Set(batch.map(row => row.sourceSha256)).size).toBe(9);
  for (const row of batch) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual([row.category]);
    expect(item?.license).toBe("CC0-1.0");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.downloadUrl).toBe(row.file);
    expect(item?.previewUrl).toBe(row.file);
    expect(row.sampleRate).toBe(44100);
    expect(row.durationSeconds).toBeGreaterThan(8);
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
