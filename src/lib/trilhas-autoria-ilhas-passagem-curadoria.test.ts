import {existsSync as legacyVaultExists} from "node:fs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-trilhas-autoria-ilhas-passagem.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("expõe composições licenciadas por gravação e não repete faixas, cortes ou formatos", () => {
  expect(batch.items).toHaveLength(1);
  expect(batch.dedup.exactHashRows).toBeGreaterThanOrEqual(108);
  expect(batch.dedup.referenceFingerprints).toBeGreaterThanOrEqual(92);
  expect(new Set(batch.items.map(t => t.fingerprintSha256)).size).toBe(batch.items.length);
  for (const track of batch.items) {
    expect(track.nearest[0]?.similarity).toBeLessThan(batch.dedup.threshold);
    expect(track.license).toBe("CC-BY-4.0");
    expect(track.licenseUrl).toBe("https://creativecommons.org/licenses/by/4.0/");
    expect(track.credit).toContain(track.source);
    expect(track.credit).toContain(track.author);
    expect(track.licenseSourceSHA256).toMatch(/^[a-f0-9]{64}$/);
    expect(track.duration).toBeGreaterThan(30);
    expect(track.loopSeamCertified).toBe(false);
  }
});

for (const track of batch.items) {
  it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("serve original íntegro e deixa crédito e licença acessíveis: " + track.title, async () => {
    expect(await getAssetEntry(track.slug)).toMatchObject({
      author: track.author, title: track.title + " · " + track.author, categories: ["music"],
      sourceUrl: track.source, license: track.license, format: track.format, sizeBytes: track.bytes,
      previewUrl: track.path, downloadUrl: track.path
    });
    const request = new NextRequest("https://roforge.local/api/v3.5/assets/" + track.slug + "/download");
    const response = await assetDownload(request, track.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe(track.format === "OGG" ? "audio/ogg" : "audio/mpeg");
    const bytes = Buffer.from(await response.arrayBuffer());
    expect(bytes.length).toBe(track.bytes);
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(track.sha256);
    const body = await readFile("vaults/doom/content/24 Catalogo/" + batch.doomNote, "utf8");
    expect(body).toContain(track.title);
    expect(body).toContain(track.source);
  });
}
