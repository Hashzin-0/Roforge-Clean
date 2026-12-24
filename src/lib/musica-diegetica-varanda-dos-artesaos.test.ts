import {existsSync as legacyVaultExists} from "node:fs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-musica-diegetica-varanda-dos-artesaos.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("separa composições completas de efeitos e de versões duplicadas", () => {
  expect(batch.items).toHaveLength(1);
  expect(batch.items.reduce((n, t) => n + t.bytes, 0)).toBeLessThan(3_700_000);
  expect(batch.dedup.exactHashRows).toBeGreaterThanOrEqual(112);
  expect(batch.dedup.fingerprintedRows).toBeGreaterThanOrEqual(96);
  expect(new Set(batch.items.map(t => t.source)).size).toBe(1);
  expect(new Set(batch.items.map(t => t.fingerprintSha256)).size).toBe(1);
  for (const t of batch.items) {
    expect(t.license).toBe("CC0-1.0");
    expect(t.licenseUrl).toBe("https://creativecommons.org/publicdomain/zero/1.0/");
    expect(t.licenseSourceSHA256).toMatch(/^[a-f0-9]{64}$/);
    expect(t.sourceSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(t.nearest[0]?.similarity).toBeLessThan(batch.dedup.threshold);
    expect(t.fullDeliveryFingerprintSimilarity).toBeGreaterThanOrEqual(0.95);
    expect(Math.abs(t.sourceAudioDecodedSeconds - t.offlineLoopCheck.decodedSeconds)).toBeLessThan(0.015);
    expect(t.loopSeamCertified).toBe(false);
    expect(t.offlineLoopCheck.status).toBe("não certificado");
    if (t.converted) {
      expect(t.format).toBe("OGG");
      expect(t.bytes).toBeLessThan(t.sourceBytes);
      expect(t.sha256).not.toBe(t.sourceSha256);
    } else {
      expect(t.format).toBe("MP3");
      expect(t.bytes).toBe(t.sourceBytes);
      expect(t.sha256).toBe(t.sourceSha256);
    }
  }
});

for (const t of batch.items) {
  it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("entrega o áudio integral e aponta a nota Doom: " + t.title, async () => {
    expect(await getAssetEntry(t.slug)).toMatchObject({
      author: t.author, title: t.title + " · " + t.author, categories: ["music"], sourceUrl: t.source,
      license: t.license, format: t.format, sizeBytes: t.bytes, previewUrl: t.path, downloadUrl: t.path
    });
    const r = await assetDownload(new NextRequest("https://roforge.local/api/v3.5/assets/" + t.slug + "/download"), t.slug);
    expect(r.status).toBe(200);
    const audio = Buffer.from(await r.arrayBuffer());
    const header = audio.subarray(0, 4).toString("ascii");
    const ogg = header === "OggS";
    expect(ogg || header.startsWith("ID3") || audio[0] === 255).toBe(true);
    expect(r.headers.get("content-type")).toBe(ogg ? "audio/ogg" : "audio/mpeg");
    expect(ogg).toBe(t.converted);
    expect(audio.length).toBe(t.bytes);
    expect(createHash("sha256").update(audio).digest("hex")).toBe(t.sha256);
    const note = "24 Catalogo/" + batch.doomNote;
    const body = await readFile("vaults/doom/content/" + note);
    const index = JSON.parse(await readFile("vaults/doom/index.json", "utf8")) as {path: string; kind: string; size: number}[];
    expect(index.filter(e => e.path === note)).toEqual([{path: note, kind: "text", size: body.length}]);
    expect(body.toString()).toContain(t.source);
    expect(body.toString()).toContain(t.offlineLoopCheck.finding);
  });
}
