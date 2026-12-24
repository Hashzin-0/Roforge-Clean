import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-foley-oficios-transporte.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("mantém seis eventos distintos com licença por gravação e créditos identificados", () => {
  expect(batch.items).toHaveLength(6);
  expect(new Set(batch.items.map(i => i.source)).size).toBe(6);
  expect(new Set(batch.items.map(i => i.pcm16kSha256)).size).toBe(6);
  expect(batch.items.filter(i => i.license === "CC-BY-4.0")).toHaveLength(5);
  for (const item of batch.items) {
    expect(item.pageSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(item.recordist.length).toBeGreaterThan(3);
    if (item.license === "CC-BY-4.0") {
      expect(item.licenseEvidence).toBe("https://creativecommons.org/licenses/by/4.0/");
    } else {
      expect(item.license).toBe("CC0-1.0");
      expect(item.licenseEvidence).toBe("https://creativecommons.org/publicdomain/zero/1.0/");
    }
    expect(item.duration).toBeGreaterThan(0);
    expect(item.duration).toBeLessThan(420);
  }
});

for (const i of batch.items) {
  it("serve a gravação completa de " + i.slug, async () => {
    const entry = await getAssetEntry(i.slug);
    expect(entry).toMatchObject({ author: i.author, categories: ["sfx"], sourceUrl: i.source, license: i.license, sizeBytes: i.bytes, previewUrl: i.path, downloadUrl: i.path });
    expect(entry?.description).toContain(i.recordist);
    const response = await assetDownload(new NextRequest("https://roforge.local/api/v3.5/assets/" + i.slug + "/download"), i.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("audio/ogg");
    const b = Buffer.from(await response.arrayBuffer());
    expect(b.toString("ascii", 0, 4)).toBe("OggS");
    const p = 27 + b[26]!;
    expect(b.subarray(p + 1, p + 7).toString("ascii")).toBe("vorbis");
    expect(b[p + 11]).toBe(i.channels);
    expect(b.readUInt32LE(p + 12)).toBe(i.rate);
    expect(i.rate).toBeLessThanOrEqual(48000);
    expect(b.length).toBe(i.bytes);
    expect(createHash("sha256").update(b).digest("hex")).toBe(i.sha256);
  });
}
