import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-spritepilot-sfx-fantasia-interface-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";
const sha = (x: Buffer) => createHash("sha256").update(x).digest("hex");

function unzip(z: Buffer) {
  const m = new Map<string, Buffer>();
  let off = 0;
  while (z.readUInt32LE(off) === 0x04034b50) {
    expect(z.readUInt16LE(off + 6)).toBe(0);
    expect(z.readUInt16LE(off + 8)).toBe(8);
    const comp = z.readUInt32LE(off + 18);
    const size = z.readUInt32LE(off + 22);
    const len = z.readUInt16LE(off + 26);
    const start = off + 30 + len + z.readUInt16LE(off + 28);
    const name = z.toString("ascii", off + 30, off + 30 + len);
    expect(m.has(name)).toBe(false);
    expect(name).toMatch(/^[a-zA-Z0-9_.-]+$/);
    const data = inflateRawSync(z.subarray(start, start + comp), { maxOutputLength: size });
    expect(data).toHaveLength(size);
    m.set(name, data);
    off = start + comp;
  }
  expect(z.readUInt32LE(off)).toBe(0x02014b50);
  return m;
}

function properties(data: Buffer): [number, number] {
  if (data.toString("ascii", 0, 4) === "RIFF") {
    expect(data.toString("ascii", 8, 12)).toBe("WAVE");
    let i = 12;
    while (i + 8 <= data.length) {
      const len = data.readUInt32LE(i + 4);
      if (data.toString("ascii", i, i + 4) === "fmt ") {
        expect(len).toBeGreaterThanOrEqual(16);
        return [data.readUInt16LE(i + 10), data.readUInt32LE(i + 12)];
      }
      i += 8 + len + (len % 2);
    }
    throw new Error("Chunk fmt ausente");
  }
  expect(data.toString("ascii", 0, 4)).toBe("OggS");
  const n = data[26]!;
  const start = 27 + n;
  expect(data.toString("ascii", start + 1, start + 7)).toBe("vorbis");
  return [data[start + 11]!, data.readUInt32LE(start + 12)];
}

it("tem dez famílias, três escopos e não reconta os estados do mesmo efeito", async () => {
  expect(batch.items).toHaveLength(10);
  expect(batch.verification.historicalRows).toBeGreaterThanOrEqual(222);
  expect(batch.verification.historicalAudioDecoded).toBeGreaterThanOrEqual(141);
  expect(new Set(batch.items.map((r) => r.domain)).size).toBe(3);
  const sources = batch.items.flatMap((x) => x.items);
  expect(sources).toHaveLength(13);
  expect(new Set(sources.map((x) => x.sourceFileSHA256)).size).toBe(13);
  expect(batch.items.filter((r) => r.items.length === 2)).toHaveLength(3);
  expect(batch.items.reduce((n, r) => n + r.bytes, 0)).toBeLessThan(3_500_000);
  for (const r of batch.items) {
    const entry = await getAssetEntry(r.slug);
    expect(entry?.categories).toEqual(["sfx"]);
    expect(entry?.license).toBe(r.license);
    expect(entry?.author).toBe(r.author);
    expect(entry?.sourceUrl).toBe(r.source);
    expect(entry?.previewKind).toBe("audio");
    expect(entry?.previewUrl).toBe(r.preview);
  }
});

for (const r of batch.items) {
  it("entrega original e licença da família " + r.slug, async () => {
    const req = new NextRequest("https://roforge.local/api/v3.5/assets/" + r.slug + "/download");
    const res = await assetDownload(req, r.slug);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe(r.items.length === 1 ? "audio/ogg" : "application/zip");
    const data = Buffer.from(await res.arrayBuffer());
    expect(data).toHaveLength(r.bytes);
    expect(sha(data)).toBe(r.sha256);
    const preview = await readFile("public" + r.preview);
    expect(sha(preview)).toBe(r.previewSha256);
    const f = r.items.length === 1 ? null : unzip(data);
    if (f) {
      expect(f.get("CREDITOS.txt")!.toString("utf8")).toContain(r.items[0]!.licenseUrl);
      expect(f.size).toBe(r.items.length + (r.license === "CC-BY-4.0" ? 2 : 1));
      if (r.license === "CC-BY-4.0") {
        expect(f.get("LICENSE-SOUNDS.txt")!.toString("utf8")).toContain("2026 Bigshadex");
      }
    }
    for (const item of r.items) {
      const bytes = f?.get(item.fileName) ?? data;
      expect(sha(bytes)).toBe(item.sourceFileSHA256);
      expect(bytes).toHaveLength(item.bytes);
      expect(properties(bytes)).toEqual([item.channels, item.rate]);
      expect(item.rate).toBeLessThanOrEqual(48_000);
      expect(item.peak).toBeLessThan(1.01);
      expect(item.durationSeconds).toBeLessThan(420);
    }
  });
}
