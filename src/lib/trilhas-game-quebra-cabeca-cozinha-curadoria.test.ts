import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-trilhas-game-quebra-cabeca-cozinha.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("reúne composições distintas com fonte primária e CC0 por faixa", () => {
  expect(batch.items).toHaveLength(2);
  expect(new Set(batch.items.map(item => item.source)).size).toBe(2);
  expect(new Set(batch.items.map(item => item.fingerprintSha256)).size).toBe(2);
  for (const track of batch.items) {
    expect(track.license).toBe("CC0-1.0");
    expect(track.licenseEvidence).toBe("https://creativecommons.org/publicdomain/zero/1.0/");
    expect(track.pageSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(track.fingerprintSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(track.nearest[0]?.similarity).toBeLessThan(batch.dedup.threshold);
    expect(track.duration).toBeLessThan(420);
    expect(track.duration).toBeGreaterThan(10);
  }
});

for (const track of batch.items) {
  it("publica a mídia íntegra de " + track.title, async () => {
    expect(await getAssetEntry(track.slug)).toMatchObject({ author: track.author, title: track.title + " · " + track.author, categories: ["music"], sourceUrl: track.source, license: track.license, format: track.format, sizeBytes: track.bytes, previewUrl: track.path, downloadUrl: track.path });
    const response = await assetDownload(new NextRequest("https://roforge.local/api/v3.5/assets/" + track.slug + "/download"), track.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe(track.format === "OGG" ? "audio/ogg" : "audio/mpeg");
    const bytes = Buffer.from(await response.arrayBuffer());
    if (track.format === "OGG") {
      expect(bytes.toString("ascii", 0, 4)).toBe("OggS");
    } else {
      expect(bytes.toString("ascii", 0, 3) === "ID3" || (bytes[0] === 0xff && (bytes[1]! & 0xe0) === 0xe0)).toBe(true);
    }
    expect(bytes.length).toBe(track.bytes);
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(track.sha256);
  });
}
