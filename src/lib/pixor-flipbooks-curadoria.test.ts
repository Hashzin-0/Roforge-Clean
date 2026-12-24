import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-pixor-flipbooks-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha = (x: Buffer) => createHash("sha256").update(x).digest("hex");

function unzip(z: Buffer) {
  const m = new Map<string, Buffer>();
  let cursor = 0;
  while (z.readUInt32LE(cursor) === 0x04034b50) {
    const p = z.readUInt32LE(cursor + 18);
    const n = z.readUInt32LE(cursor + 22);
    const nameSize = z.readUInt16LE(cursor + 26);
    const extra = z.readUInt16LE(cursor + 28);
    const name = z.subarray(cursor + 30, cursor + 30 + nameSize).toString("ascii");
    const start = cursor + 30 + nameSize + extra;
    expect(name).toMatch(/^[a-zA-Z0-9_.-]+$/);
    expect(m.has(name)).toBe(false);
    expect(z.readUInt16LE(cursor + 6)).toBe(0);
    expect(z.readUInt16LE(cursor + 8)).toBe(8);
    const data = inflateRawSync(z.subarray(start, start + p), { maxOutputLength: n });
    expect(data).toHaveLength(n);
    m.set(name, data);
    cursor = start + p;
  }
  expect(z.readUInt32LE(cursor)).toBe(0x02014b50);
  return m;
}

type Frame = { rectOffset: number[]; rectSize: number[]; imagePixelRect: number[]; durationMs: number; originalRgbaSha256: string };
type Atlas = { views: { file: string; width: number; height: number; frameTimingsMs: number[]; frames: Frame[] }[] };

it("publica famílias únicas e não soma vistas ou quadros como ativos novos", async () => {
  expect(batch.items).toHaveLength(7);
  expect(batch.items.filter((x) => x.primaryCategory === "vfx")).toHaveLength(5);
  expect(batch.items.filter((x) => x.primaryCategory === "animations")).toHaveLength(2);
  expect(batch.items.reduce((sum, x) => sum + x.allDirectionalFrames, 0)).toBe(576);
  expect(batch.verification.historicalPreviewFilesCompared).toBeGreaterThanOrEqual(100);
  expect(new Set(batch.items.map((x) => x.source.sheetSha256)).size).toBe(7);
  for (const row of batch.items) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories[0]).toBe(row.primaryCategory);
    expect(item?.sourceUrl).toBe(row.source.source);
    expect(item?.previewUrl).toBe(row.preview);
    expect(item?.license).toBe("CC0-1.0");
    expect(item?.author).toBe(batch.author);
  }
});

for (const row of batch.items) {
  it("entrega origem, licença, tempos e oito retângulos direcionais de " + row.slug, async () => {
    const req = new NextRequest("https://roforge.local/api/v3.5/assets/" + row.slug + "/download");
    const res = await assetDownload(req, row.slug);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/zip");
    const data = Buffer.from(await res.arrayBuffer());
    expect(data).toHaveLength(row.bytes);
    expect(sha(data)).toBe(row.sha256);
    const files = unzip(data);
    expect(files.size).toBe(11);
    expect(sha(files.get("source-original.png")!)).toBe(row.source.sheetSha256);
    expect(sha(files.get("LICENSE.txt")!)).toBe(row.licenseNoticeSHA256);
    expect(files.get("LICENSE.txt")!.toString("utf8")).toContain(batch.licenseUrl);
    expect(sha(files.get("atlas.json")!)).toBe(row.atlasSHA256);
    const atlas = JSON.parse(files.get("atlas.json")!.toString("utf8")) as Atlas;
    expect(atlas.views).toHaveLength(8);
    expect(new Set(atlas.views.map((x) => x.file)).size).toBe(8);
    for (const [i, view] of atlas.views.entries()) {
      const l = row.thinAtlasSummaries[i]!;
      const png = files.get(view.file)!;
      expect(sha(png)).toBe(l.sha256);
      expect(png.toString("ascii", 12, 16)).toBe("IHDR");
      expect(png.readUInt32BE(16)).toBe(view.width);
      expect(png.readUInt32BE(20)).toBe(view.height);
      expect(png[25]).toBe(6);
      expect(view.width).toBeLessThanOrEqual(1024);
      expect(view.height).toBeLessThanOrEqual(1024);
      expect(view.width % row.flipbookColumns).toBe(0);
      expect(view.height % row.flipbookRows).toBe(0);
      expect(view.frames).toHaveLength(row.frameCountPerView);
      expect(view.frames.map((f) => f.durationMs)).toEqual(view.frameTimingsMs);
      expect(view.frames.reduce((n, f) => n + f.durationMs, 0)).toBe(row.durationMs);
      for (const [j, f] of view.frames.entries()) {
        const pitch = row.sourceCell + 4;
        const x = (j % row.flipbookColumns) * pitch;
        const y = Math.floor(j / row.flipbookColumns) * pitch;
        expect(f.rectOffset).toEqual([x, y]);
        expect(f.rectSize).toEqual([pitch, pitch]);
        expect(f.imagePixelRect).toEqual([x + 2, y + 2, row.sourceCell, row.sourceCell]);
      }
    }
    const preview = await readFile("public" + row.preview);
    expect(sha(preview)).toBe(row.previewSha256);
    expect(preview.toString("ascii", 8, 12)).toBe("WEBP");
    expect(preview.indexOf("ANIM")).toBeGreaterThan(0);
  });
}
