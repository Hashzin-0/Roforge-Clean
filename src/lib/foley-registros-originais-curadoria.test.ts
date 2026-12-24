import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-foley-registros-originais.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("documenta seis gravações e licença por arquivo, sem variantes da mesma tomada", () => {
  expect(batch.items).toHaveLength(6);
  expect(new Set(batch.items.map(i => i.pcm16kSha256)).size).toBe(6);
  expect(new Set(batch.items.map(i => i.author)).size).toBe(3);
  for (const item of batch.items) {
    expect(item.pageSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(item.licenseEvidenceArtifactSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(item.duration).toBeGreaterThan(0);
    expect(item.duration).toBeLessThan(420);
    if (item.archiveMember) {
      expect(item.format).toBe("WAV");
      expect(item.license).toBe("CC0-1.0");
      expect(item.archiveSha256).toMatch(/^[a-f0-9]{64}$/);
      expect(item.licenseEvidence).toBe("https://creativecommons.org/publicdomain/zero/1.0/");
    } else {
      expect(item.format).toBe("MP3");
      expect(item.license).toBe("Public Domain");
      expect(item.licenseEvidence).toMatch(/^https:\/\/www\.(nps|usgs)\.gov\//);
    }
  }
});

for (const i of batch.items) {
  it("disponibiliza o áudio original completo de " + i.slug, async () => {
    expect(await getAssetEntry(i.slug)).toMatchObject({ author: i.author, categories: ["sfx"], sourceUrl: i.source, license: i.license, sizeBytes: i.bytes, previewUrl: i.path, downloadUrl: i.path });
    const req = new NextRequest("https://roforge.local/api/v3.5/assets/" + i.slug + "/download");
    const response = await assetDownload(req, i.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe(i.format === "WAV" ? "audio/wav" : "audio/mpeg");
    const bytes = Buffer.from(await response.arrayBuffer());
    if (i.format === "WAV") {
      expect(bytes.toString("ascii", 0, 4)).toBe("RIFF");
      expect(bytes.toString("ascii", 8, 12)).toBe("WAVE");
    } else {
      expect(bytes.toString("ascii", 0, 3) === "ID3" || (bytes[0] === 0xff && (bytes[1]! & 0xe0) === 0xe0)).toBe(true);
    }
    expect(bytes.length).toBe(i.bytes);
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(i.sha256);
  });
}
