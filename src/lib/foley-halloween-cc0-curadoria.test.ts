import {existsSync as legacyVaultExists} from "node:fs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it, vi } from "vitest";
import lot from "../../assets/curadoria-foley-halloween-cc0-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";
import { readSyncText } from "./server/resource-sync-feed";
import { readVantaFile } from "./vault-files";

vi.mock("next/cache", () => ({
  unstable_cache: (callback: (...args: unknown[]) => unknown) => callback,
}));

const sha = (data: Buffer) => createHash("sha256").update(data).digest("hex");

function wavChunks(buf: Buffer) {
  expect(buf.toString("ascii", 0, 4)).toBe("RIFF");
  expect(buf.toString("ascii", 8, 12)).toBe("WAVE");
  expect(buf.readUInt32LE(4) + 8).toBe(buf.length);
  const chunks = new Map<string, Buffer>();
  let i = 12;
  while (i + 8 <= buf.length) {
    const name = buf.toString("ascii", i, i + 4);
    const sectionLen = buf.readUInt32LE(i + 4);
    const end = i + 8 + sectionLen;
    expect(end).toBeLessThanOrEqual(buf.length);
    chunks.set(name, buf.subarray(i + 8, end));
    i = end + (sectionLen % 2);
  }
  return chunks;
}

it("conta cinco gravações diversas, com proveniência e comparação de conteúdo", () => {
  expect(lot.resources).toHaveLength(5);
  expect(new Set(lot.resources.map(x => x.author)).size).toBe(5);
  expect(new Set(lot.resources.map(x => x.sourceUrl)).size).toBe(5);
  expect(new Set(lot.resources.map(x => x.pcmMono8kSha256)).size).toBe(5);
  expect(lot.verification.totalCatalogSfx).toBeGreaterThanOrEqual(297);
  expect(lot.verification.uniqueAudioDecoded).toBeGreaterThanOrEqual(270);
  expect(lot.verification.familiesWithAudioDecoded).toBeGreaterThanOrEqual(220);
  expect(lot.verification.candidatePairs).toHaveLength(10);
  expect(lot.verification.sourceIdDuplicates).toBe(0);
  expect(lot.verification.decodedPcmDuplicates).toBe(0);
  expect(lot.testedStudio).toBe(false);
  expect(lot.originals).toBe("public-hq-mp3s");
  for (const x of lot.resources) {
    expect(x.sourceLicense).toBe("CC0-1.0");
    expect(x.licenseUrl).toBe("https://creativecommons.org/publicdomain/zero/1.0/");
    expect(x.pageSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(x.sourceMediaSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(x.previewSourceUrl).toContain("cdn.freesound.org/previews/");
    expect(x.sampleRate).toBeLessThanOrEqual(48000);
    expect(x.clippedSamples).toBe(0);
    expect(Math.abs(x.durationSeconds - x.durationOnPageSeconds)).toBeLessThan(0.01);
    expect(x.nearestPublished[0]?.score).toBeLessThan(lot.verification.normalizedCorrelationThreshold);
  }
});

for (const x of lot.resources) {
  it("serve WAV PCM16 com hash, amostras e autoria: " + x.slug, async () => {
    expect(await getAssetEntry(x.slug)).toMatchObject({
      categories: ["sfx"], author: x.author, sourceUrl: x.sourceUrl, license: "CC0-1.0",
      downloadUrl: x.downloadUrl, previewUrl: x.downloadUrl, format: "WAV", sizeBytes: x.sizeBytes,
    });
    const res = await assetDownload(new NextRequest("https://roforge.local/api/v3.5/assets/" + x.slug + "/download"), x.slug);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("audio/wav");
    const body = Buffer.from(await res.arrayBuffer());
    expect(sha(body)).toBe(x.downloadSha256);
    expect(body.length).toBe(x.sizeBytes);
    const chunks = wavChunks(body);
    const fmt = chunks.get("fmt ");
    const pcm = chunks.get("data");
    const credits = chunks.get("LIST");
    if (!fmt || !pcm || !credits) throw Error("WAV sem PCM ou crédito");
    expect(fmt.readUInt16LE(0)).toBe(1);
    expect(fmt.readUInt16LE(2)).toBe(x.channels);
    expect(fmt.readUInt32LE(4)).toBe(x.sampleRate);
    expect(fmt.readUInt16LE(14)).toBe(16);
    expect(pcm.length).toBe(x.frames * x.channels * 2);
    expect(sha(pcm)).toBe(x.decodedPcmSha256);
    expect(credits.toString("utf8")).toContain(x.author);
  });
}

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("indexa e serve a nota de uso e direitos no Doom, sem injetar o índice legado no sync", async () => {
  const key = "24 Catalogo/" + lot.doomNote;
  const body = await readFile("vaults/doom/content/" + key);
  const index = JSON.parse(await readFile("vaults/doom/index.json", "utf8")) as Array<{ path: string; kind: string; size: number }>;
  expect(index.filter(x => x.path === key)).toEqual([{ path: key, kind: "text", size: body.length }]);
  expect(body.toString()).toContain("AudioEmitter");
  for (const x of lot.resources) expect(body.toString()).toContain(x.sourceUrl);
  expect(await readVantaFile("doom", key)).toEqual(body);
  expect(await readSyncText("vault", "doom", key)).toBeNull();
});
