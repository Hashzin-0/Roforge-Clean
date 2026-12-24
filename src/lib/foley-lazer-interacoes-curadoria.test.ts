import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-foley-lazer-interacoes.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("agrupa os takes em seis famílias e conserva licenças e proveniência", () => {
  expect(batch.items).toHaveLength(6);
  expect(new Set(batch.items.map(i => i.source)).size).toBe(6);
  expect(new Set(batch.items.map(i => i.pcm16kSha256)).size).toBe(6);
  for (const item of batch.items) {
    expect(item.pageSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(item.license).toBe("CC0-1.0");
    expect(item.licenseEvidence).toMatch(/^https:\/\/(creativecommons\.org|bigsoundbank\.com)\//);
    expect(item.duration).toBeGreaterThan(0);
    expect(item.duration).toBeLessThan(420);
  }
});

for (const i of batch.items) {
  it("serve integralmente o OGG de " + i.slug, async () => {
    expect(await getAssetEntry(i.slug)).toMatchObject({ author: i.author, categories: ["sfx"], sourceUrl: i.source, license: i.license, sizeBytes: i.bytes, previewUrl: i.path, downloadUrl: i.path });
    const req = new NextRequest("https://roforge.local/api/v3.5/assets/" + i.slug + "/download");
    const response = await assetDownload(req, i.slug);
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
