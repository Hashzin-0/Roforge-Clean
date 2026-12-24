import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync, inflateSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-rotas-ambientacao-vfx-20261222.json";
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

it("conta famílias e não quadros, direções, tamanhos ou componentes de um efeito", () => {
  expect(batch).toHaveLength(7);
  expect(batch.filter((r) => r.family === "portal")).toHaveLength(2);
  expect(batch.filter((r) => r.family === "ambientação")).toHaveLength(3);
  expect(batch.filter((r) => r.family === "rastro")).toHaveLength(2);
  expect(batch.reduce((n, r) => n + r.media.frames.length, 0)).toBe(386);
  expect(new Set(batch.map((r) => r.source.originalPngSha256)).size).toBe(7);
  expect(batch.filter((r) => r.license === "CC0-1.0")).toHaveLength(2);
  const records = new Map(batch.flatMap((r) => Object.entries(r.dedup.pairs)));
  expect(records.size).toBe(56);
  expect(Array.from(records.values()).every((m) => m.representativeFramePairs > 0 && !m.meetsNearDuplicateRule)).toBe(true);
  expect(batch.every((r) => !r.studioTested && !r.dedup.historicalExactMatch && r.dedup.historicalHashCount > 0)).toBe(true);
});
for (const row of batch) {
  it("entrega arquivo auditável e importável: " + row.slug, async () => {
    expect(await getAssetEntry(row.slug)).toMatchObject({
      categories: ["vfx"], origin: "external", author: row.author, sourceUrl: row.source.sourceUrl,
      license: row.license, sizeBytes: row.bytes, downloadUrl: row.file, previewUrl: row.preview,
    });
    const preview = await readFile("public" + row.preview);
    expect(sha(preview)).toBe(row.previewSha256);
    expect(preview.toString("ascii",8,12)).toBe("WEBP");
    const response = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(response.status).toBe(200);
    const bytes = Buffer.from(await response.arrayBuffer());
    expect(bytes).toHaveLength(row.bytes);
    expect(sha(bytes)).toBe(row.sha256);
    const zip = unzip(bytes);
    expect([...zip.keys()].sort()).toEqual(Object.keys(row.membersSha256).sort());
    for (const [n,digest] of Object.entries(row.membersSha256)) expect(sha(zip.get(n)!)).toBe(digest);
    expect(zip.get("CREDITOS.txt")!.toString()).toContain(row.requiredCredit);
    expect(zip.get("LICENSE.txt")!.toString()).toContain(row.licenseUrl);
    expect(zip.get("LEIA-ME.txt")!.toString()).toContain("Não testado no Roblox Studio");
    expect(JSON.parse(zip.get("manifesto.json")!.toString())).toMatchObject({ source: row.source, media: row.media });
    const data = zip.get(row.media.mediaFile)!;
    const { w, h, pixels } = pngRgba(data);
    const c = row.media.cell;
    expect([w,h]).toEqual([row.media.width,row.media.height]);
    if (row.media.mode === "ImageLabel") {
      expect(sha(zip.get("original.png")!)).toBe(row.source.originalPngSha256);
      expect(row.media.pivot).toHaveLength(2);
      expect(row.media.clips.length).toBe(h / c);
      for (const [i, q] of row.media.clips.entries()) {
        expect(q.start).toBe(i * 8);
        expect(q.loop).toBe(true);
        if (!("durationsMs" in q)) throw new Error("Sem tempos do clip");
        expect(q.durationsMs).toHaveLength(8);
        expect(q.durationsMs.every((ms) => Number.isInteger(ms) && ms > 0)).toBe(true);
      }
    } else {
      expect(sha(data)).toBe(row.source.originalPngSha256);
    }
    if (row.media.mode === "Grid8x8") {
      expect([w,h,c]).toEqual([1024,1024,128]);
      expect(row.media.clips).toMatchObject([{ start: 0, length: 64, loop: true, fps: 30 }]);
      const metadata = zip.get("origem-metadados.json")!;
      expect(sha(metadata)).toBe(row.source.timingSha256);
      expect(JSON.parse(metadata.toString())).toMatchObject({ rows: 8, columns: 8, frames: 64, loop: true, fps: 30 });
    }
    if (row.media.mode === "Trail") {
      expect([w,h,c]).toEqual([256,256,256]);
      expect(row.media.clips).toEqual([]);
      expect(zip.get("LEIA-ME.txt")!.toString()).toMatch(/Attachment0.*Attachment1.*TextureMode = Stretch, TextureLength = 1/);
    }
    expect(row.media.frames).toHaveLength(w / c * (h / c));
    for (const [j, frame] of row.media.frames.entries()) {
      const col = w / c;
      const [x,y,fw,fh] = frame.rect;
      expect([x,y,fw,fh]).toEqual([j % col * c,Math.floor(j / col) * c,c,c]);
      const p = rect(pixels,w,x,y,fw,fh);
      expect(sha(p)).toBe(frame.pixelSha256);
      let painted = 0, soft = 0;
      for (let k = 3; k < p.length; k += 4) {
        if (p[k]) painted++;
        if (p[k] > 0 && p[k] < 255) soft++;
      }
      expect([painted,soft,c*c-painted]).toEqual([frame.painted,frame.soft,frame.transparent]);
      expect(painted > 0 && painted < c*c).toBe(true);
    }
  });
}
