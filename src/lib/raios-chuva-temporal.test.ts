import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync, inflateSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-raios-chuva-temporal-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");
function unzip(data: Buffer) {
  const entries = new Map<string, Buffer>();
  let offset = 0;
  while (offset + 30 <= data.length && data.readUInt32LE(offset) === 0x04034b50) {
    const len = data.readUInt16LE(offset + 26);
    const start = offset + 30 + len + data.readUInt16LE(offset + 28);
    const end = start + data.readUInt32LE(offset + 18);
    const name = data.toString("ascii", offset + 30, offset + 30 + len);
    expect(data.readUInt16LE(offset + 6) & 9).toBe(0);
    expect(data.readUInt16LE(offset + 8)).toBe(8);
    expect(end).toBeLessThanOrEqual(data.length);
    expect(entries.has(name)).toBe(false);
    expect(name).toMatch(/^(?:[a-z-]+\.png|(?:origem-metadados|manifesto)\.json|LEIA-ME\.txt|CREDITOS\.txt|LICENSE\.txt)$/);
    const child = inflateRawSync(data.subarray(start, end), { maxOutputLength: 5_000_000 });
    expect(child).toHaveLength(data.readUInt32LE(offset + 22));
    entries.set(name, child);
    offset = end;
  }
  expect(data.readUInt32LE(offset)).toBe(0x02014b50);
  return entries;
}
function pngRgba(file: Buffer) {
  expect(file.toString("hex", 0, 8)).toBe("89504e470d0a1a0a");
  expect(file.toString("ascii", 12, 16)).toBe("IHDR");
  expect([...file.subarray(24, 29)]).toEqual([8, 6, 0, 0, 0]);
  const w = file.readUInt32BE(16);
  const h = file.readUInt32BE(20);
  expect(w > 0 && h > 0 && w <= 1024 && h <= 1024).toBe(true);
  const compressed: Buffer[] = [];
  for (let a = 8; a + 12 <= file.length;) {
    const n = file.readUInt32BE(a);
    const id = file.toString("ascii", a + 4, a + 8);
    const end = a + 8 + n;
    expect(end + 4).toBeLessThanOrEqual(file.length);
    if (id === "IDAT") compressed.push(file.subarray(a + 8, end));
    if (id === "IEND") break;
    a = end + 4;
  }
  const step = 4 * w;
  const unz = inflateSync(Buffer.concat(compressed), { maxOutputLength: h * (step + 1) });
  expect(unz).toHaveLength(h * (step + 1));
  const pixels = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    const mode = unz[y * (step + 1)];
    if (mode > 4) throw new Error("Filtro PNG inesperado");
    for (let i = 0; i < step; i++) {
      const off = y * step + i;
      const left = i >= 4 ? pixels[off - 4] : 0;
      const up = y ? pixels[off - step] : 0;
      const corner = y && i >= 4 ? pixels[off - step - 4] : 0;
      const est = left + up - corner;
      const paeth = Math.abs(est - left) <= Math.abs(est - up) && Math.abs(est - left) <= Math.abs(est - corner)
        ? left : Math.abs(est - up) <= Math.abs(est - corner) ? up : corner;
      pixels[off] = (unz[y * (step + 1) + i + 1] + [0, left, up, Math.floor((left + up) / 2), paeth][mode]) & 255;
    }
  }
  return { w, h, pixels };
}
function rect(buf: Buffer, stride: number, x: number, y: number, w: number, h: number) {
  return Buffer.concat(Array.from({ length: h }, (_, j) => buf.subarray(4 * ((y + j) * stride + x), 4 * ((y + j) * stride + x + w))));
}

it("separa sete famílias de arte, sem contar resoluções nem orientações", () => {
  expect(batch).toHaveLength(7);
  expect(batch.filter((r) => r.family === "raio")).toHaveLength(3);
  expect(batch.filter((r) => r.license === "CC0-1.0")).toHaveLength(2);
  expect(batch.filter((r) => r.media.layout === "Grid8x8")).toHaveLength(4);
  expect(batch.filter((r) => r.media.layout === "static")).toHaveLength(2);
  expect(batch.filter((r) => r.media.reducedFile)).toHaveLength(2);
  expect(new Set(batch.map((r) => r.source.originalSha256)).size).toBe(7);
  expect(batch.every((r) => r.category === "vfx" && r.source.creationEvidence && r.studioTested === false)).toBe(true);
  const photo = batch.filter((r) => r.source.conversion);
  expect(photo).toHaveLength(2);
  expect(photo.every((r) => typeof r.crossSilhouetteIoU === "number" && r.crossSilhouetteIoU > 0 && r.crossSilhouetteIoU < 0.3)).toBe(true);
});
for (const row of batch) {
  it("serve ZIP e mídia com direitos, máscaras e atlas auditáveis: " + row.slug, async () => {
    expect(await getAssetEntry(row.slug)).toMatchObject({
      author: row.author, sourceUrl: row.source.sourceUrl, license: row.license,
      sizeBytes: row.bytes, categories: ["vfx"], origin: "external",
      downloadUrl: row.file, previewUrl: row.preview,
    });
    const preview = await readFile("public" + row.preview);
    expect(sha(preview)).toBe(row.previewSha256);
    expect(preview.toString("ascii", 8, 12)).toBe("WEBP");
    const response = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(response.status).toBe(200);
    const buf = Buffer.from(await response.arrayBuffer());
    expect(buf).toHaveLength(row.bytes);
    expect(sha(buf)).toBe(row.sha256);
    const zip = unzip(buf);
    expect([...zip.keys()].sort()).toEqual(Object.keys(row.membersSha256).sort());
    for (const [n,digest] of Object.entries(row.membersSha256)) expect(sha(zip.get(n)!)).toBe(digest);
    expect(zip.get("CREDITOS.txt")!.toString()).toContain(row.requiredCredit);
    expect(zip.get("LICENSE.txt")!.toString()).toContain(row.licenseUrl);
    expect(zip.get("LEIA-ME.txt")!.toString()).toContain("Não testado no Roblox Studio");
    expect(JSON.parse(zip.get("manifesto.json")!.toString())).toMatchObject({ source: row.source, media: row.media, studioTested: false });
    const { w, h, pixels } = pngRgba(zip.get("efeito.png")!);
    expect([w,h]).toEqual([row.media.width,row.media.height]);
    const cw = w / row.media.columns;
    const ch = h / row.media.rows;
    expect(Number.isInteger(cw) && Number.isInteger(ch)).toBe(true);
    const origin = zip.get("original.png");
    if (origin) expect(sha(origin)).toBe(row.source.originalSha256);
    if (row.media.layout === "Grid8x8") {
      expect([w,h,cw,ch]).toEqual([1024,1024,128,128]);
      expect(sha(zip.get("efeito.png")!)).toBe(row.source.originalSha256);
      expect(row.media.clips).toMatchObject([{ start: 0, length: 64, loop: true, fps: 30 }]);
      const mp = zip.get("origem-metadados.json")!;
      expect(sha(mp)).toBe(row.source.metadataSha256);
      expect(JSON.parse(mp.toString())).toMatchObject({ columns: 8, rows: 8, frames: 64, fps: 30, loop: true });
    }
    if (row.media.layout === "image-label") {
      expect([cw,ch]).toEqual([96,96]);
      expect(row.media.pivot).toEqual([48,77]);
      expect(row.media.clips).toHaveLength(8);
      for (const [i,c] of row.media.clips.entries()) {
        expect(c.start).toBe(i*6);
        expect("durationMs" in c && c.durationMs.reduce((a,b) => a+b,0)).toBe(500);
        expect(c.loop).toBe(false);
      }
    }
    expect(row.media.frames).toHaveLength(row.media.columns * row.media.rows);
    for (const [j, frame] of row.media.frames.entries()) {
      const [x, y, fw, fh] = frame.rect;
      expect([x,y,fw,fh]).toEqual([j % row.media.columns * cw,Math.floor(j / row.media.columns) * ch,cw,ch]);
      const cell = rect(pixels,w,x,y,fw,fh);
      expect(sha(cell)).toBe(frame.pixelSha256);
      let visible = 0;
      let sum = 0;
      for (let k = 3; k < cell.length; k += 4) { sum += cell[k]; if (cell[k]) visible++; }
      expect([visible,cw*ch-visible,sum]).toEqual([frame.visible,frame.transparent,frame.alphaSum]);
      expect(visible > 0).toBe(true);
    }
    if (row.media.reducedFile) {
      const rv = zip.get(row.media.reducedFile)!;
      expect(sha(rv)).toBe(row.media.reducedSha256);
      expect(sha(pngRgba(rv).pixels)).toBe(row.media.frames[0].pixelSha256);
    }
  });
}
