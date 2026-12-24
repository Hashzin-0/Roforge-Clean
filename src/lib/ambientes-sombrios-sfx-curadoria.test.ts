import {existsSync as legacyVaultExists} from "node:fs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-sfx-ambientes-sombrios-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("seleciona cinco cenas com gravações e direitos distintos, sem trilha, autoplay ou loops certificados", () => {
  expect(batch.items).toHaveLength(5);
  expect(new Set(batch.items.map(i => i.source)).size).toBe(5);
  expect(new Set(batch.items.map(i => i.pcm16kSha256)).size).toBe(5);
  expect(new Set(batch.items.map(i => i.tag)).size).toBe(5);
  expect(batch.items.reduce((n, x) => n + x.bytes, 0)).toBeLessThan(3_200_000);
  expect(batch.verification.sfxCatalogRows).toBeGreaterThanOrEqual(277);
  expect(batch.verification.historyFilesDecoded).toBeGreaterThanOrEqual(255);
  expect(batch.roblox).toMatchObject({uploaded: false, studioPlaytest: false, noSoundtrack: true, noAttackEffects: true});
  for (const item of batch.items) {
    expect(item.license).toBe("CC0-1.0");
    expect(item.licenseUrl).toBe("https://creativecommons.org/publicdomain/zero/1.0/");
    expect(item.pageSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(item.frequency).toBeLessThanOrEqual(48000);
    expect(Math.abs(item.diagnostics.decodedSeconds - item.durationListed)).toBeLessThan(0.1);
    expect(item.diagnostics.loopCertified).toBe(false);
    expect(Math.max(...Object.values(item.nearestWaveNormalizedChecked))).toBeLessThan(0.86);
  }
});

for (const x of batch.items) {
  it("valida a rota e a integridade do áudio: " + x.title, async () => {
    expect(await getAssetEntry(x.slug)).toMatchObject({
      categories: ["sfx"], author: x.author, sourceUrl: x.source, license: x.license, previewUrl: x.path, downloadUrl: x.path, sizeBytes: x.bytes
    });
    const q = await assetDownload(new NextRequest("https://roforge.local/api/v3.5/assets/" + x.slug + "/download"), x.slug);
    expect(q.status).toBe(200);
    expect(q.headers.get("content-type")).toBe("audio/mpeg");
    const b = Buffer.from(await q.arrayBuffer());
    expect(b.length).toBe(x.bytes);
    expect(b.subarray(0,3).toString("ascii") === "ID3" || b[0] === 255).toBe(true);
    expect(createHash("sha256").update(b).digest("hex")).toBe(x.sha256);
  });
}

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("o Doom aponta cada tomada e preserva as orientações de som espacial", async () => {
  const name = "24 Catalogo/Feedback ambiental Roblox - Ambientes sombrios.md";
  const b = await readFile("vaults/doom/content/" + name);
  const idx = JSON.parse(await readFile("vaults/doom/index.json", "utf8")) as {path: string; kind: string; size: number}[];
  expect(idx.filter(row => row.path === name)).toEqual([{path: name, kind: "text", size: b.length}]);
  for (const x of batch.items) expect(b.toString()).toContain(x.source);
  expect(b.toString()).toContain("AudioEmitter");
  expect(b.toString()).toContain("nenhuma emenda foi certificada");
});
