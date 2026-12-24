import {existsSync as legacyVaultExists} from "node:fs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import lot from "../../assets/curadoria-clima-temporal.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("documenta a origem, arquivo integral e ausência de loop certificado", () => {
  expect(lot.items).toHaveLength(2);
  expect(new Set(lot.items.map(x => x.source)).size).toBe(2);
  expect(new Set(lot.items.map(x => x.pcmMono8kSHA256)).size).toBe(2);
  expect(lot.verification.uniqueReferencesDecoded).toBeGreaterThan(5);
  expect(lot.items.reduce((n, x) => n + x.bytes, 0)).toBeLessThan(3_400_000);
  for (const x of lot.items) {
    expect(x.license).toBe("CC0-1.0");
    expect(x.licenseUrl).toBe("https://creativecommons.org/publicdomain/zero/1.0/");
    expect(x.sourceMedia.startsWith("https://cdn.freesound.org/previews/")).toBe(true);
    expect(x.pageSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(Math.abs(x.sourceListedSeconds - x.durationSeconds)).toBeLessThan(0.02);
    expect(x.sampleRate).toBeLessThanOrEqual(48000);
    expect(x.nearest[0]?.combinedScore).toBeLessThan(lot.verification.nearestScoreThreshold);
    expect(x.loopCertified).toBe(false);
  }
});

for (const q of lot.items) {
  it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("entrega o MP3 íntegro e indexa no Doom: " + q.title, async () => {
    expect(await getAssetEntry(q.slug)).toMatchObject({
      categories: ["sfx"], author: q.author, sourceUrl: q.source, license: q.license, format: "MP3",
      downloadUrl: q.path, previewUrl: q.path, sizeBytes: q.bytes
    });
    const r = await assetDownload(new NextRequest("https://roforge.local/api/v3.5/assets/" + q.slug + "/download"), q.slug);
    expect(r.status).toBe(200);
    expect(r.headers.get("content-type")).toBe("audio/mpeg");
    const b = Buffer.from(await r.arrayBuffer());
    expect(b.length).toBe(q.bytes);
    expect(b.subarray(0, 3).toString("ascii") === "ID3" || b[0] === 255).toBe(true);
    expect(createHash("sha256").update(b).digest("hex")).toBe(q.sha256);
    const file = "24 Catalogo/" + lot.doomNote;
    const doc = await readFile("vaults/doom/content/" + file);
    const idx = JSON.parse(await readFile("vaults/doom/index.json", "utf8")) as {path: string; kind: string; size: number}[];
    expect(idx.filter(x => x.path === file)).toEqual([{path: file, kind: "text", size: doc.length}]);
    expect(doc.toString()).toContain(q.source);
  });
}
