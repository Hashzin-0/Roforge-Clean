import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-oga-sons-objetos-civis-20261222.json";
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

it("agrupa estados e variantes e declara cada modificação", async () => {
  expect(batch.items).toHaveLength(9);
  expect(new Set(batch.items.map(row => row.slug)).size).toBe(9);
  const files = batch.items.flatMap(row => row.items);
  expect(files).toHaveLength(11);
  expect(new Set(files.map(row => row.normalizedPCM16kFloatSHA256)).size).toBe(11);
  expect(batch.items.filter(row => row.items.length === 2)).toHaveLength(2);
  expect(batch.verification.sfxCatalogRows).toBeGreaterThanOrEqual(232);
  expect(batch.verification.historyDecoded).toBeGreaterThanOrEqual(150);
  expect(files.filter(row => row.sourceSHA256 === row.sha256)).toHaveLength(10);
  const clock = files.find(row => row.member === "ticking_clock.wav")!;
  expect(clock.sourceSHA256).toBe(batch.verification.originalClockSHA256);
  expect(clock.sourceSHA256).not.toEqual(clock.sha256);
  expect(clock.seconds).toBeCloseTo(8, 2);
  const credits = new Map(batch.authors.map(author => [author.source,author]));
  for (const row of batch.items) {
    expect((await getAssetEntry(row.slug))).toMatchObject({categories:["sfx"],author:row.author,sourceUrl:row.source,license:"CC0-1.0",previewKind:"audio",previewUrl:row.preview,downloadUrl:row.download});
    expect(credits.get(row.source)?.legal).toEqual(row.licenseUrl);
    expect(credits.get(row.source)?.sourceSHA256).toMatch(/^[a-f0-9]{64}$/);
  }
});

for (const row of batch.items) {
  it("entrega e verifica o áudio de " + row.slug, async () => {
    const req = new NextRequest("https://roforge.local/api/v3.5/assets/" + row.slug + "/download");
    const res = await assetDownload(req, row.slug);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe(row.items.length === 1 ? "audio/ogg" : "application/zip");
    const bytes = Buffer.from(await res.arrayBuffer());
    expect(bytes).toHaveLength(row.bytes);
    expect(sha(bytes)).toBe(row.sha256);
    const preview = await readFile("public" + row.preview);
    expect(sha(preview)).toBe(row.previewSha256);
    const archive = row.items.length === 2 ? unzip(bytes) : null;
    if (archive) {
      expect(archive.get("CREDITOS.txt")?.toString("utf8")).toContain(row.source);
      expect(archive.get("CREDITOS.txt")?.toString("utf8")).toContain(row.licenseUrl);
      expect(archive.size).toBe(row.items.length + 1);
    }
    for (const f of row.items) {
      const current = archive?.get(f.fileName) ?? bytes;
      expect(sha(current)).toBe(f.sha256);
      expect(current).toHaveLength(f.bytes);
      expect(properties(current)).toEqual([f.channels, f.rate]);
      expect(f.rate).toBeLessThanOrEqual(48000);
      expect(f.seconds).toBeLessThan(420);
      expect(f.peak).toBeLessThan(1.05);
      expect(f.rms).toBeGreaterThan(0.0001);
    }
  });
}
