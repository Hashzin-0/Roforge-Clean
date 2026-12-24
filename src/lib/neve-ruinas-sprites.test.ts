import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync, inflateSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-neve-ruinas-sprites-20261222.json";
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
    expect(name).toMatch(/^(?:[a-z-]+\.png|manifesto\.json|LEIA-ME\.txt|CREDITOS\.txt|LICENSE\.txt)$/);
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

it("conta famílias novas, não quadros ou direções", () => {
  expect(batch).toHaveLength(12);
  expect(new Set(batch.map((r) => r.author)).size).toBe(6);
  expect(new Set(batch.map((r) => r.media.maskSha256)).size).toBe(12);
  expect(batch.every((r) => r.category === "2d" && !r.studioTested && r.source.noAiEvidence)).toBe(true);
  expect(batch.reduce((n, r) => n + r.media.frames.length, 0)).toBe(21);
  expect(batch.filter((r) => r.license === "CC-BY-4.0")).toHaveLength(3);
});

for (const row of batch) {
  it("entrega o sprite original verificável: " + row.slug, async () => {
    expect(await getAssetEntry(row.slug)).toMatchObject({
      categories: [row.category], origin: "external", author: row.author, sourceUrl: row.sourceUrl,
      license: row.license, downloadUrl: row.file, previewUrl: row.preview, sizeBytes: row.bytes,
    });
    const preview = await readFile("public" + row.preview);
    expect(sha(preview)).toBe(row.previewSha256);
    expect(preview.toString("ascii", 8, 12)).toBe("WEBP");
    const r = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(r.status).toBe(200);
    const bytes = Buffer.from(await r.arrayBuffer());
    expect(bytes).toHaveLength(row.bytes);
    expect(sha(bytes)).toBe(row.sha256);
    const zip = unzip(bytes);
    expect([...zip.keys()].sort()).toEqual(Object.keys(row.membersSha256).sort());
    for (const [entry, digest] of Object.entries(row.membersSha256)) expect(sha(zip.get(entry)!)).toBe(digest);
    expect(zip.get("CREDITOS.txt")!.toString()).toContain(row.requiredCredit);
    expect(zip.get("LICENSE.txt")!.toString()).toContain(row.licenseUrl);
    expect(zip.get("LEIA-ME.txt")!.toString()).toContain("Não testado no Roblox Studio");
    expect(JSON.parse(zip.get("manifesto.json")!.toString())).toMatchObject({ source: row.source, media: row.media });
    const m = row.media;
    const { w, h, pixels } = pngRgba(zip.get("sprite.png")!);
    expect([w, h]).toEqual([m.width, m.height]);
    const original = zip.get("original.png");
    if (original) expect(sha(original)).toBe(row.source.originalPngSha256);
    // A folha original incluída pode usar formato PNG indexado. O PNG de
    // entrega sempre é RGBA8 e seus pixels de cada região já são verificáveis.
    if (m.grouping === "loop-sugerido") expect(m.durationsMs).toEqual(Array(8).fill(100));
    if (m.grouping === "direcoes") expect(m.directions).toEqual(["frente", "costas", "perfil"]);
    for (const f of m.frames) {
      const [x, y, width, height] = f.rect;
      const [ax, ay, aw, ah] = f.artRect;
      const [sx, sy, sw, sh] = f.sourceRect;
      expect([width, height]).toEqual(m.cell);
      expect([sw, sh]).toEqual([aw, ah]);
      expect(sx >= 0 && sy >= 0 && sx + sw <= row.source.originalSize[0] && sy + sh <= row.source.originalSize[1]).toBe(true);
      expect(x + width <= w && y + height <= h && ax >= x + m.gutter && ay >= y + m.gutter).toBe(true);
      const art = rect(pixels, w, ax, ay, aw, ah);
      expect(sha(art)).toBe(f.pixelSha256);
      const rgba = Array.from({ length: aw * ah }, (_, i) => art.subarray(i * 4, i * 4 + 4));
      expect(rgba.some((p) => p[3] === 255)).toBe(true);
      if (m.grouping === "direcoes") {
        expect(f.pixelSha256).not.toBe(f.originalPixelSha256);
        expect(rgba.some((p) => p[0] === 101 && p[1] === 255 && p[2] === 0 && p[3] === 255)).toBe(false);
      } else expect(f.pixelSha256).toBe(f.originalPixelSha256);
      for (let cy = y; cy < y + height; cy++) {
        for (let cx = x; cx < x + width; cx++) {
          if (cx >= ax && cx < ax + aw && cy >= ay && cy < ay + ah) continue;
          expect(pixels[4 * (cy * w + cx) + 3]).toBe(0);
        }
      }
    }
  });
}
