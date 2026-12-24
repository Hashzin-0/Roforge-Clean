import {existsSync as legacyVaultExists} from "node:fs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-sfx-interface-4-eventos.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("mantém quatro causas de feedback e apenas uma faixa para cada", () => {
  expect(batch.items.map(x => x.role)).toEqual(["confirmar", "erro", "foco", "alternância"]);
  expect(new Set(batch.items.map(x => x.source)).size).toBe(4);
  expect(new Set(batch.items.map(x => x.pcm16kSha256)).size).toBe(4);
  expect(batch.items.reduce((sum, x) => sum + x.bytes, 0)).toBeLessThan(250_000);
  expect(batch.verification.historyFilesDecoded).toBeGreaterThanOrEqual(225);
  expect(batch.roblox).toMatchObject({ published: false, testedInStudio: false, noAutoplay: true, noCombat: true });
  for (const x of batch.items) {
    expect(x.license).toBe("CC0-1.0");
    expect(x.licenseUrl).toBe("https://creativecommons.org/publicdomain/zero/1.0/");
    expect(x.pageSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(x.diagnostics.sampleRate).toBeLessThanOrEqual(48_000);
    expect(x.diagnostics.initialOnsetSeconds).toBeLessThan(0.055);
    expect(x.diagnostics.amplitudeMax).toBeLessThan(1);
    expect(x.diagnostics.decodedSeconds).toBeLessThan(0.5);
    expect(x.nearest[0]?.score).toBeLessThan(batch.verification.nearestScoreThreshold);
    if (x.adaptation) {
      expect(x.unmodified).toBe(false);
      expect(x.diagnostics.channels).toBe(1);
      expect(x.adaptation.waveformComparisonMaxError).toBeLessThan(0.00005);
      expect(x.diagnostics.decodedSeconds + x.adaptation.initialTrimMilliseconds / 1000).toBeCloseTo(x.sourceDuration, 2);
    } else {
      expect(x.unmodified).toBe(true);
      expect(x.sha256).toBe(x.sourceSha256);
    }
  }
});

for (const a of batch.items) {
  it("serve a amostra WAV completa e confere a licença: " + a.title, async () => {
    expect(await getAssetEntry(a.slug)).toMatchObject({
      categories: ["sfx"], author: a.author, sourceUrl: a.source, license: a.license, format: "WAV",
      downloadUrl: a.path, previewUrl: a.path, sizeBytes: a.bytes
    });
    const r = await assetDownload(new NextRequest("https://roforge.local/api/v3.5/assets/" + a.slug + "/download"), a.slug);
    expect(r.status).toBe(200);
    expect(r.headers.get("content-type")).toBe("audio/wav");
    const b = Buffer.from(await r.arrayBuffer());
    expect(b.length).toBe(a.bytes);
    expect(b.subarray(0, 4).toString("ascii")).toBe("RIFF");
    expect(b.subarray(8, 12).toString("ascii")).toBe("WAVE");
    expect(createHash("sha256").update(b).digest("hex")).toBe(a.sha256);
  });
}

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("indexa a nota de uso sem disparos por hover/atualização falsa", async () => {
  const path = "24 Catalogo/" + batch.doomNote;
  const note = await readFile("vaults/doom/content/" + path);
  const index = JSON.parse(await readFile("vaults/doom/index.json", "utf8")) as {path: string; kind: string; size: number}[];
  expect(index.filter(x => x.path === path)).toEqual([{path, kind: "text", size: note.length}]);
  expect(note.toString()).toContain("mudou de verdade");
  for (const x of batch.items) expect(note.toString()).toContain(x.source);
});
