import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-wyzowl-sfx-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("entrega 21 efeitos Wyzowl completos com sincronização verificável", async () => {
  expect(batch).toHaveLength(21);
  expect(new Set(batch.map(row => row.sourceSha256)).size).toBe(21);
  for (const row of batch) {
    expect(row.syncMs).toBeGreaterThanOrEqual(0);
    expect(row.syncMs).toBeLessThan(row.durationMs);
    expect(row.sampleRate).toBe(48000);
    const entry = await getAssetEntry(row.slug);
    expect(entry?.categories).toEqual(["sfx"]);
    expect(entry?.license).toBe("CC0-1.0");
    expect(entry?.previewUrl).toBe(row.file);
    expect(entry?.downloadUrl).toBe(row.file);
    expect(entry?.sourceUrl).toBe(row.sourceUrl);
    const r = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(r.status).toBe(200);
    expect(r.headers.get("content-type")).toBe("audio/ogg");
    const b = Buffer.from(await r.arrayBuffer());
    expect(b.subarray(0, 4).toString()).toBe("OggS");
    expect(b).toHaveLength(row.bytes);
    expect(createHash("sha256").update(b).digest("hex")).toBe(row.sha256);
  }
}, 30000);
