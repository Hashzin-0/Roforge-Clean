import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-bigsoundbank-foley-a-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha256 = (x: Buffer) => createHash("sha256").update(x).digest("hex");

function verifyVorbis(bytes: Buffer) {
  let address = 0;
  let serial: number | undefined;
  let pageCount = 0;
  let framesAtLastPage = 0;
  let channels = 0;
  let rate = 0;
  while (address < bytes.length) {
    expect(bytes.subarray(address, address + 5)).toEqual(Buffer.from([79, 103, 103, 83, 0]));
    const flags = bytes[address + 5]!;
    const granule = bytes.readBigInt64LE(address + 6);
    const sequence = bytes.readUInt32LE(address + 18);
    expect(sequence).toBe(pageCount);
    const pageSegments = bytes[address + 26]!;
    const dataStart = address + 27 + pageSegments;
    const pageBytes = bytes.subarray(address + 27, dataStart).reduce((n, v) => n + v, 0);
    const next = dataStart + pageBytes;
    expect(next).toBeLessThanOrEqual(bytes.length);
    serial ??= bytes.readUInt32LE(address + 14);
    expect(bytes.readUInt32LE(address + 14)).toBe(serial);
    expect(Boolean(flags & 2)).toBe(address === 0);
    expect(Boolean(flags & 4)).toBe(next === bytes.length);
    if (address === 0) {
      expect(bytes.subarray(dataStart, dataStart + 7)).toEqual(Buffer.from([1, 118, 111, 114, 98, 105, 115]));
      channels = bytes[dataStart + 11]!;
      rate = bytes.readUInt32LE(dataStart + 12);
    }
    if (next === bytes.length) framesAtLastPage = Number(granule);
    address = next;
    pageCount++;
  }
  expect(address).toBe(bytes.length);
  expect(pageCount).toBeGreaterThan(2);
  return { framesAtLastPage, channels, rate };
}

it("catalogou foleys distintos com fonte e licença por gravação, sem duplicar hash ou função", async () => {
  expect(batch.verification.historicalAudioDecoded).toBeGreaterThanOrEqual(85);
  expect(batch.verification.catalogSoundEntriesReviewed).toBeGreaterThanOrEqual(190);
  expect(batch.items.length).toBe(11);
  const uniquenessKeys = batch.items.map((x) => [x.sourceId, x.slug, x.sha256, x.officialOggUrl, x.normalizedPcm35sSha256]);
  for (const key of [0, 1, 2, 3, 4]) {
    expect(new Set(uniquenessKeys.map((row) => row[key])).size).toBe(batch.items.length);
  }
  expect(new Set(batch.items.map((x) => x.cueType)).size).toBeGreaterThanOrEqual(3);
  for (const row of batch.items) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["sfx"]);
    expect(item?.license).toBe("CC0-1.0");
    expect(item?.author).toBe(row.author);
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.previewUrl).toBe(row.path);
    expect(item?.previewKind).toBe("audio");
    expect(item?.downloadUrl).toBe(row.path);
    expect(row.sourceUrl).toMatch(/bigsoundbank\.com\/.+-s\d{4}\.html$/);
  }
});

it("preserva OGG original e verifica um único fluxo Vorbis, canais, frequência e duração", async () => {
  for (const row of batch.items) {
    const bytes = await readFile("public" + row.path);
    expect(bytes).toHaveLength(row.bytes);
    expect(sha256(bytes)).toBe(row.sha256);
    expect(row.bytes).toBeLessThan(20_000_000);
    const { framesAtLastPage, channels, rate } = verifyVorbis(bytes);
    expect(channels).toBe(row.channels);
    expect([1, 2]).toContain(channels);
    expect(rate).toBe(row.sampleRate);
    expect(rate).toBeLessThanOrEqual(48_000);
    expect(framesAtLastPage / rate).toBeCloseTo(row.durationSeconds, 3);
    expect(row.samplesPerChannel / rate).toBeCloseTo(row.durationSeconds, 1);
    expect(row.durationSeconds).toBeLessThan(420);
  }
});

it("serve pela API a mesma gravação original usada na prévia estática", async () => {
  for (const row of batch.items.filter((_, i) => [0, batch.items.length - 1].includes(i))) {
    const url = "https://roforge.local/api/v3.5/assets/" + row.slug + "/download";
    const res = await assetDownload(new NextRequest(url), row.slug);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/^audio\/ogg/);
    expect(sha256(Buffer.from(await res.arrayBuffer()))).toBe(row.sha256);
  }
}, 30_000);
