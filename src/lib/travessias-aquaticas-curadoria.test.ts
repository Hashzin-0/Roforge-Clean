import {existsSync as legacyVaultExists} from "node:fs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import lot from "../../assets/curadoria-travessias-aquaticas-cc0.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("conta só quatro tomadas CC0 e as diferencia de ambiência e UI", () => {
  expect(lot.items).toHaveLength(4);
  expect(lot.items.map(x => x.role)).toEqual(["poça rasa", "ponte de tábuas", "acostagem", "crosta de gelo"]);
  expect(new Set(lot.items.map(x => x.author)).size).toBe(4);
  expect(new Set(lot.items.map(x => x.source)).size).toBe(4);
  expect(new Set(lot.items.map(x => x.pcmMono8kSHA256)).size).toBe(4);
  expect(lot.verification.uniqueReferencesDecoded).toBeGreaterThan(15);
  expect(lot.items.reduce((n, x) => n + x.bytes, 0)).toBeLessThan(3_300_000);
  expect(lot.roblox).toMatchObject({ uploaded: false, studioPlaytest: false, noCombat: true, noBackgroundLoops: true });
  for (const x of lot.items) {
    expect(x.license).toBe("CC0-1.0");
    expect(x.licenseUrl).toBe("https://creativecommons.org/publicdomain/zero/1.0/");
    expect(x.rightsPageSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(x.sourceSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(x.unchangedDecodedPCM16).toBe(true);
    expect(x.loopCertified).toBe(false);
    expect(x.sampleRate).toBeLessThanOrEqual(48000);
    expect(x.nearest[0]?.combinedScore).toBeLessThan(lot.verification.nearestScoreThreshold);
    expect(Math.abs(x.durationSeconds - x.sourceListedSeconds)).toBeLessThan(0.01);
  }
});

for (const x of lot.items) {
  it("serve a gravação WAV íntegra pela API: " + x.title, async () => {
    expect(await getAssetEntry(x.slug)).toMatchObject({
      categories: ["sfx"], author: x.author, sourceUrl: x.source, license: "CC0-1.0",
      downloadUrl: x.path, previewUrl: x.path, format: "WAV", sizeBytes: x.bytes
    });
    const response = await assetDownload(new NextRequest("https://roforge.local/api/v3.5/assets/" + x.slug + "/download"), x.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("audio/wav");
    const file = Buffer.from(await response.arrayBuffer());
    expect(file.subarray(0, 4).toString()).toBe("RIFF");
    expect(file.subarray(8, 12).toString()).toBe("WAVE");
    expect(file.length).toBe(x.bytes);
    expect(createHash("sha256").update(file).digest("hex")).toBe(x.sha256);
  });
}

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("Doom inclui créditos e uso acionado por evento sem áudio automático contínuo", async () => {
  const key = "24 Catalogo/" + lot.doomNote;
  const body = await readFile("vaults/doom/content/" + key);
  const idx = JSON.parse(await readFile("vaults/doom/index.json", "utf8")) as {path: string; kind: string; size: number}[];
  expect(idx.filter(x => x.path === key)).toEqual([{path: key, kind: "text", size: body.length}]);
  expect(body.toString()).toContain("AudioEmitter");
  for (const x of lot.items) expect(body.toString()).toContain(x.source);
});
