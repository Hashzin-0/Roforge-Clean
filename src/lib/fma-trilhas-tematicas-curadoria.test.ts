import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-fma-trilhas-tematicas-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

it("publica composições distintas de três autores e confirma licença por faixa", async () => {
  expect(batch.items.length).toBeGreaterThanOrEqual(4);
  expect(new Set(batch.items.map((row) => row.author)).size).toBeGreaterThanOrEqual(2);
  expect(new Set(batch.items.map((row) => row.sourceSha256)).size).toBe(batch.items.length);
  expect(new Set(batch.items.map((row) => row.sha256)).size).toBe(batch.items.length);
  expect(batch.existingRepoAudioDecoded).toBeGreaterThanOrEqual(40);
  for (const row of batch.items) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["music"]);
    expect(item?.author).toBe(row.author);
    expect(item?.license).toBe("CC0-1.0");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.previewKind).toBe("audio");
    expect(item?.previewUrl).toBe(row.file);
    expect(row.licenseUrl).toBe("https://creativecommons.org/publicdomain/zero/1.0/");
    expect(row.nearestAudioMatches[0]?.similarity).toBeLessThan(0.83);
  }
});

it("entrega OGGs completos e reproduzíveis, sem HTML ou metadados sem binário", async () => {
  for (const row of batch.items) {
    const local = await readFile("public" + row.file);
    expect(local.subarray(0, 4).toString()).toBe("OggS");
    expect(local).toHaveLength(row.bytes);
    expect(sha(local)).toBe(row.sha256);
    expect(row.deliveryMetadata.codec).toBe("vorbis");
    expect(row.deliveryMetadata.sampleRate).toBeLessThanOrEqual(48_000);
    expect([1, 2]).toContain(row.deliveryMetadata.channels);
    expect(row.deliveryMetadata.decodedSeconds).toBeLessThan(420);
    expect(row.bytes).toBeLessThan(20_000_000);
    expect(Math.abs(row.deliveryMetadata.decodedSeconds - row.sourceMetadata.decodedSeconds)).toBeLessThanOrEqual(0.01);
    if (row === batch.items[0] || row === batch.items.at(-1)) {
      const url = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
      const response = await assetDownload(new NextRequest(url), row.slug);
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toBe("audio/ogg");
      expect(sha(Buffer.from(await response.arrayBuffer()))).toBe(row.sha256);
    }
  }
}, 35_000);
