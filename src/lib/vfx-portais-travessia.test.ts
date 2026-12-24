import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync, inflateSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-vfx-portais-travessia-20261222.json";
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
    expect(name).toMatch(/^(?:[a-z-]+\.(?:png|glb)|manifesto\.json|LEIA-ME\.txt|CREDITOS\.txt|LICENSE\.txt)$/);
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

it("conta cinco atlas e duas máscaras, não quadros, etapas ou escalas", () => {
  expect(batch).toHaveLength(7);
  expect(batch.filter(r => r.kind === "portrait-atlas")).toHaveLength(5);
  expect(batch.filter(r => r.kind === "trail-texture")).toHaveLength(2);
  expect(new Set(batch.map(r => r.sourceUrl)).size).toBe(5);
  expect(new Set(batch.map(r => r.mediaSha256)).size).toBe(batch.length);
  expect(batch.reduce((n, r) => n + (r.media.frames?.length ?? 0), 0)).toBe(120);
  expect(batch.every(r => r.category === "vfx" && r.authorNoGenerativeAI && !r.studioTested)).toBe(true);
  expect(batch.filter(r => r.license === "CC-BY-4.0").map(r => r.author)).toEqual(["Pixelnauta"]);
});

for (const row of batch) {
  it("serve os pixels originais e o manifesto: " + row.slug, async () => {
    expect(await getAssetEntry(row.slug)).toMatchObject({ categories: ["vfx"], origin: "external",
      author: row.author, sourceUrl: row.sourceUrl, license: row.license, downloadUrl: row.file,
      previewUrl: row.preview, sizeBytes: row.bytes });
    const preview = await readFile("public" + row.preview);
    expect(sha(preview)).toBe(row.previewSha256);
    expect(preview.toString("ascii", 8, 12)).toBe("WEBP");
    const response = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(response.status).toBe(200);
    const body = Buffer.from(await response.arrayBuffer());
    expect(body).toHaveLength(row.bytes);
    expect(sha(body)).toBe(row.sha256);
    const zip = unzip(body);
    expect([...zip.keys()].sort()).toEqual(Object.keys(row.membersSha256).sort());
    for (const [name, hash] of Object.entries(row.membersSha256)) expect(sha(zip.get(name)!)).toBe(hash);
    expect(zip.get("CREDITOS.txt")?.toString()).toContain(row.author);
    expect(zip.get("LICENSE.txt")?.toString()).toContain(row.licenseUrl);
    expect(zip.get("LEIA-ME.txt")?.toString()).toContain("Não testado no Roblox Studio");
    expect(JSON.parse(zip.get("manifesto.json")!.toString()).media).toEqual(row.media);
    const m = row.media;
    const { w, h, pixels } = pngRgba(zip.get(row.mediaFilename)!);
    expect([w,h]).toEqual([m.width,m.height]);
    if (m.frames && m.clips && m.cell && m.gutter) {
      let used = 0;
      for (const clip of m.clips) {
        expect(clip.firstFrame).toBe(used);
        expect(clip.durationsMs).toHaveLength(clip.count);
        expect(clip.durationsMs.every(t => t > 0)).toBe(true);
        used += clip.count;
      }
      expect(used).toBe(m.frames.length);
      expect(m.clips.filter(c => c.loop).length).toBeLessThanOrEqual(1);
      for (const [i, f] of m.frames.entries()) {
        expect(f.index).toBe(i);
        const [x,y,fw,fh] = f.rect;
        const [ax,ay,aw,ah] = f.artRect;
        expect([fw,fh]).toEqual(m.cell);
        expect([ax - x, ay - y]).toEqual([m.gutter,m.gutter]);
        expect(x + fw <= w && y + fh <= h).toBe(true);
        expect(f.origin.every(coordinate => coordinate > 0 && coordinate < fw)).toBe(true);
        const c = rect(pixels,w,ax,ay,aw,ah);
        expect(sha(c)).toBe(f.sourceRgbaSha256);
        let hasAlpha = false;
        let outside = 0;
        for (let cy = y; cy < y + fh; cy++) {
          for (let cx = x; cx < x + fw; cx++) {
            if (!pixels[4 * (cy * w + cx) + 3]) continue;
            hasAlpha = true;
            if (cx < ax || cx >= ax + aw || cy < ay || cy >= ay + ah) outside++;
          }
        }
        expect(outside).toBe(0);
        expect(!hasAlpha).toBe(f.transparent);
      }
      if (m.clips.length === 3) {
        const [open, loop, close] = m.clips;
        expect(m.frames[open.count - 1].sourceRgbaSha256).toBe(m.frames[loop.firstFrame].sourceRgbaSha256);
        expect(m.frames[loop.firstFrame].sourceRgbaSha256).toBe(m.frames[close.firstFrame].sourceRgbaSha256);
        expect(m.frames[0].sourceRgbaSha256).toBe(m.frames.at(-1)?.sourceRgbaSha256);
        expect(m.clips.map(c => c.durationsMs.reduce((n, t) => n + t, 0))).toEqual([720,1920,720]);
      }
    } else {
      expect(row.kind).toBe("trail-texture");
      expect([w,h,m.margin,m.scale]).toEqual([64,64,2,6]);
      const original = pngRgba(zip.get("motivo-origem.png")!);
      expect([original.w,original.h]).toEqual([10,10]);
      expect(sha(original.pixels)).toBe(m.sourceRgbaSha256);
      let wrong = 0;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const tx = Math.floor((x-2)/6);
          const ty = Math.floor((y-2)/6);
          const candidate = pixels.readUInt32BE(4*(y*w+x));
          const expected = tx < 0 || ty < 0 || tx >= 10 || ty >= 10 ? 0 : original.pixels.readUInt32BE(4*(ty*10+tx));
          if (candidate !== expected) wrong++;
        }
      }
      expect(wrong).toBe(0);
      expect(zip.get("LEIA-ME.txt")?.toString()).toContain("Trail.Texture");
    }
  });
}
