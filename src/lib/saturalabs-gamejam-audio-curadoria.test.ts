import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-saturalabs-gamejam-audio-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

it("separa os efeitos e não reconta as tomadas alternativas", async () => {
  expect(batch.items.length).toBeGreaterThanOrEqual(6);
  expect(batch.historicalDecoded).toBeGreaterThanOrEqual(40);
  expect(new Set(batch.items.map((r) => r.source)).size).toBe(batch.items.length);
  expect(new Set(batch.items.flatMap((r) => r.sourceMedia.map((t) => t.sha256))).size)
    .toBe(batch.items.reduce((n, r) => n + r.sourceMedia.length, 0));
  for (const row of batch.items) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["sfx"]);
    expect(item?.license).toBe("CC0-1.0");
    expect(item?.author).toBe("Saturalabs");
    expect(item?.sourceUrl).toBe(row.source);
    expect(item?.previewUrl).toBe(row.preview);
    expect(item?.previewKind).toBe("audio");
  }
});

it("entrega WAVs originais e agrupa as famílias com múltiplas tomadas", async () => {
  for (const row of batch.items) {
    const preview = await readFile("public" + row.preview);
    expect(preview.subarray(0, 4).toString()).toBe("RIFF");
    expect(preview.subarray(8, 12).toString()).toBe("WAVE");
    expect(sha(preview)).toBe(row.sourceMedia[0]?.sha256);
    const content = await readFile("public" + row.file);
    expect(sha(content)).toBe(row.sha256);
    expect(content).toHaveLength(row.bytes);
    if (row.sourceMedia.length > 1) {
      expect(content.readUInt32LE(0)).toBe(0x04034b50);
      for (const take of row.sourceMedia) expect(content.includes(take.name)).toBe(true);
    }
    if (row === batch.items[0] || row === batch.items.at(-1)) {
      const uri = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
      const response = await assetDownload(new NextRequest(uri), row.slug);
      expect(response.status).toBe(200);
      expect(sha(Buffer.from(await response.arrayBuffer()))).toBe(row.sha256);
    }
  }
}, 30_000);
