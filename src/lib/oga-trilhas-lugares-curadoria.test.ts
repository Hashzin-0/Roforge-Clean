import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-oga-trilhas-lugares-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

it("serve seis faixas completas CC0 de compositores diferentes", async () => {
  expect(batch.items).toHaveLength(6);
  expect(new Set(batch.items.map((row) => row.author)).size).toBe(6);
  expect(batch.items.filter((row) => row.converted)).toHaveLength(2);
  for (const row of batch.items) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["music"]);
    expect(item?.license).toBe(row.license);
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.previewUrl).toBe(row.file);
    expect(row.codec_name).toBe("vorbis");
    expect(Math.abs(row.sourceFormat.seconds - row.seconds)).toBeLessThan(0.1);
    const local = await readFile("public" + row.file);
    expect(local.subarray(0, 4).toString()).toBe("OggS");
    expect(local).toHaveLength(row.bytes);
    expect(sha(local)).toBe(row.sha256);
    if (!row.converted) expect(row.sha256).toBe(row.sourceSha256);
    const url = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
    const response = await assetDownload(new NextRequest(url), row.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("audio/ogg");
    expect(sha(Buffer.from(await response.arrayBuffer()))).toBe(row.sha256);
  }
}, 35_000);
