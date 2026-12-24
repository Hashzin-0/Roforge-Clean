import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-trilhas-marimba-reino-cenario-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha = (value: Buffer) => createHash("sha256").update(value).digest("hex");

it("conta apenas composições distintas e autorizações por faixa", async () => {
  expect(batch.items.length).toBeGreaterThanOrEqual(2);
  expect(batch.filter.referenceFingerprints).toBeGreaterThanOrEqual(70);
  expect(batch.filter.referenceCatalogFiles).toBeGreaterThanOrEqual(88);
  expect(batch.items.reduce((n, x) => n + x.bytes, 0)).toBeLessThanOrEqual(3_500_000);
  expect(new Set(batch.items.map((x) => x.author)).size).toBe(batch.items.length);
  expect(new Set(batch.items.map((x) => x.sourceSha256)).size).toBe(batch.items.length);
  for (const row of batch.items) {
    const i = await getAssetEntry(row.slug);
    expect(i?.categories).toEqual(["music"]);
    expect(i?.sourceUrl).toBe(row.sourcePage);
    expect(i?.author).toBe(row.author);
    expect(i?.license).toBe(row.license);
    expect(i?.downloadUrl).toBe(row.uri);
    expect(i?.previewUrl).toBe(row.uri);
    expect(i?.previewKind).toBe("audio");
    expect(row.preservationFingerprintScore).toBeGreaterThan(0.94);
    expect(row.nearest.every((x) => x.similarity <= batch.filter.threshold)).toBe(true);
  }
});

for (const row of batch.items) {
  it("entrega faixa OGG completa para Studio: " + row.slug, async () => {
    const data = await readFile("public" + row.uri);
    expect(sha(data)).toBe(row.oggSHA256);
    if (row.license.startsWith("CC-BY-")) expect(data.toString("latin1").toLowerCase()).toContain("license=" + row.licenseUrl.toLowerCase());
    expect(data).toHaveLength(row.bytes);
    expect(data.subarray(0, 5)).toEqual(Buffer.from([79, 103, 103, 83, 0]));
    let cursor = 0;
    let trackSerial: number | undefined;
    let finalGranule = 0;
    while (cursor < data.length) {
      expect(data.toString("ascii", cursor, cursor + 4)).toBe("OggS");
      trackSerial ??= data.readUInt32LE(cursor + 14);
      expect(data.readUInt32LE(cursor + 14)).toBe(trackSerial);
      const laces = data[cursor + 26]!;
      const start = cursor + 27 + laces;
      const size = data.subarray(cursor + 27, start).reduce((n, x) => n + x, 0);
      const next = start + size;
      expect(next).toBeLessThanOrEqual(data.length);
      if (cursor === 0) {
        expect(data.toString("ascii", start + 1, start + 7)).toBe("vorbis");
        expect(data[start + 11]).toBe(row.channels);
        expect(data.readUInt32LE(start + 12)).toBe(row.sampleRate);
      }
      expect(Boolean(data[cursor + 5]! & 4)).toBe(next === data.length);
      if (next === data.length) finalGranule = Number(data.readBigInt64LE(cursor + 6));
      cursor = next;
    }
    expect(finalGranule / row.sampleRate).toBeCloseTo(row.durationSeconds, 5);
    expect(row.durationSeconds).toBeLessThan(420);
    expect(row.sampleRate).toBeLessThanOrEqual(48_000);
    const req = new NextRequest("https://roforge.local/api/v3.5/assets/" + row.slug + "/download");
    const res = await assetDownload(req, row.slug);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("audio/ogg");
    expect(sha(Buffer.from(await res.arrayBuffer()))).toBe(row.oggSHA256);
  }, 30_000);
}
