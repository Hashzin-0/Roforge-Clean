import { createHash } from "node:crypto";
import { inflateRawSync } from "node:zlib";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-feedback-audiovisual-inventario-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");
function unpack(data: Buffer) {
  const files = new Map<string, Buffer>();
  let off = 0;
  while (off + 30 <= data.length && data.readUInt32LE(off) === 0x04034b50) {
    const compressed = data.readUInt32LE(off + 18);
    const size = data.readUInt32LE(off + 22);
    const nl = data.readUInt16LE(off + 26);
    const start = off + 30 + nl + data.readUInt16LE(off + 28);
    const name = data.toString("ascii", off + 30, off + 30 + nl);
    expect(data.readUInt16LE(off + 6) & 9).toBe(0);
    expect(data.readUInt16LE(off + 8)).toBe(8);
    expect(files.has(name)).toBe(false);
    expect(start + compressed).toBeLessThanOrEqual(data.length);
    const child = inflateRawSync(data.subarray(start, start + compressed), { maxOutputLength: 100_000 });
    expect(child).toHaveLength(size);
    files.set(name, child);
    off = start + compressed;
  }
  expect(data.readUInt32LE(off)).toBe(0x02014b50);
  return files;
}
function measure(pcm: Buffer) {
  expect(pcm.subarray(0, 4).toString()).toBe("RIFF");
  expect(pcm.subarray(8, 12).toString()).toBe("WAVE");
  let ptr = 12;
  let sample: Buffer | undefined;
  while (ptr + 8 < pcm.length) {
    const type = pcm.toString("ascii", ptr, ptr + 4);
    const len = pcm.readUInt32LE(ptr + 4);
    const b = pcm.subarray(ptr + 8, ptr + 8 + len);
    expect(b).toHaveLength(len);
    if (type === "fmt ") expect([b.readUInt16LE(0), b.readUInt16LE(2), b.readUInt32LE(4), b.readUInt16LE(14)]).toEqual([1, 1, 48000, 16]);
    if (type === "data") sample = b;
    ptr += 8 + len + (len % 2);
  }
  if (!sample) throw Error("WAV sem dados");
  const rms: number[] = [];
  let max = 0;
  for (let i = 0; i < sample.length; i += 2) max = Math.max(max, Math.abs(sample.readInt16LE(i)));
  for (let i = 0; i + 480 <= sample.length; i += 480) {
    let acc = 0;
    for (let j = i; j < i + 480; j += 2) acc += (sample.readInt16LE(j) / 32768) ** 2;
    rms.push(Math.sqrt(acc / 240));
  }
  const p = Math.max(...rms);
  return { frames: sample.length / 2, onset: rms.findIndex(x => x >= p * 0.13) * 5, first: rms.findIndex(x => x >= p * 0.7) * 5, peak: rms.indexOf(p) * 5, peakDbfs: 20 * Math.log10(max / 32768) };
}

it("entrega um kit UX que acopla duas mídias ao mesmo resultado, sem duplicar categoria", async () => {
  const x = await getAssetEntry(batch.slug);
  expect(x).toMatchObject({ categories: ["ux"], license: "CC0-1.0", origin: "own", downloadUrl: batch.file, previewUrl: batch.preview, sizeBytes: batch.bytes });
  expect(sha(await readFile("public" + batch.preview))).toBe(batch.previewSha256);
  expect(batch.pendingSilent).toBe(true);
  expect(batch.visualAtMs).toBe(0);
  expect(batch.measuredInRoblox).toBe(false);
});

it("o HTML é navegável pelos controles nativos, mas não toca áudio, não executa código e não navega", async () => {
  const route = new NextRequest("https://example.test/api/v3.5/assets/" + batch.slug + "/download");
  const resp = await assetDownload(route, batch.slug);
  expect(resp.status).toBe(200);
  expect(resp.headers.get("Content-Type")).toBe("application/zip");
  const body = Buffer.from(await resp.arrayBuffer());
  expect(body.length).toBe(batch.bytes);
  expect(sha(body)).toBe(batch.sha256);
  const zip = unpack(body);
  expect([...zip.keys()].sort()).toEqual(Object.keys(batch.membersSha256).sort());
  for (const [name, hash] of Object.entries(batch.membersSha256)) expect(sha(zip.get(name)!)).toBe(hash);
  const html = zip.get("estudo-silencioso.html")!.toString();
  expect(html).toContain("default-src 'none'");
  expect(html).toContain("media-src 'none'");
  expect(html).not.toMatch(/<(?:script|audio|video|iframe|form|link)\b|\bon\w+=|\b(?:href|src)=|@import/i);
  expect([...html.matchAll(/<details data-state="([a-z-]+)"/g)].map(m => m[1])).toEqual(["aguardando", "confirmado", "nao-salvo"]);
  expect(html.match(/<summary>/g)).toHaveLength(3);
  expect(html).toContain("Nada confirmado ainda");
  expect(html).toContain("sem movimento");
  const png = zip.get("estados-roblox.png")!;
  expect([png.readUInt32BE(16), png.readUInt32BE(20), png[25]]).toEqual([960, 320, 6]);
  expect(sha(zip.get("estados.svg")!)).toBe(batch.visual.svgSha256);
  expect(zip.get("AVISO-AUDIO-ORIGINAL.txt")?.toString()).toContain("CC0");
  expect(zip.get("CREDITOS.txt")?.toString()).toContain("ObsydianX");
  expect(new Set(batch.audio.map(a => a.sha256)).size).toBe(2);
  for (const r of batch.audio) {
    const b = zip.get(r.file)!;
    const read = measure(b);
    expect(read.frames).toBe(r.frames);
    expect(read.onset).toBe(r.firstOnsetMs);
    expect(read.first).toBe(r.prominentOnsetMs);
    expect(read.peak).toBe(r.peakRmsMs);
    expect(read.peakDbfs).toBeLessThanOrEqual(-5.98);
    expect(html).toContain("trecho proeminente em " + read.first + " ms");
  }
});
