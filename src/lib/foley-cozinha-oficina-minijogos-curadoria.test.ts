import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-foley-cozinha-oficina-minijogos.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("valida fontes distintas e a duração integral dos MP3 HQ CC0", () => {
  expect(batch.items).toHaveLength(7);
  expect(new Set(batch.items.map(item => item.author)).size).toBe(7);
  expect(new Set(batch.items.map(item => item.pcm16kSha256)).size).toBe(7);
  for (const item of batch.items) {
    expect(item.source).toMatch(/^https:\/\/freesound\.org\/people\/[^/]+\/sounds\/\d+\/$/);
    expect(item.sourceMedia).toMatch(/^https:\/\/cdn\.freesound\.org\/previews\/\d+\/\d+_\d+-hq\.mp3$/);
    expect(item.license).toBe("CC0-1.0");
    expect(item.licenseEvidence).toBe("https://creativecommons.org/publicdomain/zero/1.0/");
    expect(item.pageSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(Math.abs(item.durationListed - item.duration)).toBeLessThan(0.12);
    expect(item.rate).toBeLessThanOrEqual(48000);
  }
});

for (const item of batch.items) {
  it("serve o MP3 íntegro de " + item.slug, async () => {
    expect(await getAssetEntry(item.slug)).toMatchObject({ author: item.author, categories: ["sfx"], sourceUrl: item.source, license: item.license, sizeBytes: item.bytes, previewUrl: item.path, downloadUrl: item.path });
    const response = await assetDownload(new NextRequest("https://roforge.local/api/v3.5/assets/" + item.slug + "/download"), item.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("audio/mpeg");
    const bytes = Buffer.from(await response.arrayBuffer());
    expect(bytes.toString("ascii", 0, 3) === "ID3" || (bytes[0] === 0xff && (bytes[1]! & 0xe0) === 0xe0)).toBe(true);
    expect(bytes.length).toBe(item.bytes);
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(item.sha256);
  });
}
