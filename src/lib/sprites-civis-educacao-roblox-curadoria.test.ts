import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-sprites-civis-educacao-roblox-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha = (value: Buffer) => createHash("sha256").update(value).digest("hex");

function unpack(data: Buffer) {
  const files = new Map<string, Buffer>();
  let offset = 0;
  while (offset + 30 <= data.length && data.readUInt32LE(offset) === 0x04034b50) {
    expect(data.readUInt16LE(offset + 6) & 9).toBe(0);
    expect(data.readUInt16LE(offset + 8)).toBe(8);
    const compressed = data.readUInt32LE(offset + 18);
    const raw = data.readUInt32LE(offset + 22);
    const nameLen = data.readUInt16LE(offset + 26);
    const start = offset + 30 + nameLen + data.readUInt16LE(offset + 28);
    expect(start + compressed).toBeLessThanOrEqual(data.length);
    const name = data.toString("ascii", offset + 30, offset + 30 + nameLen);
    expect(name).toMatch(/^(?:[a-z-]+\.png|manifesto\.json|CREDITOS\.txt|LEIA-ME\.txt|AVISO-ORIGINAL\.txt|LICENSE\.txt)$/);
    expect(files.has(name)).toBe(false);
    const member = inflateRawSync(data.subarray(start, start + compressed), { maxOutputLength: 400_000 });
    expect(member).toHaveLength(raw);
    files.set(name, member);
    offset = start + compressed;
  }
  expect(data.readUInt32LE(offset)).toBe(0x02014b50);
  return files;
}

it("conta 19 famílias de quatro autores e não multiplica o relógio", () => {
  expect(batch).toHaveLength(19);
  expect(new Set(batch.map((row) => row.sourceUrl)).size).toBe(4);
  expect(batch.filter((row) => row.family === "market")).toHaveLength(9);
  expect(batch.filter((row) => row.family === "farm")).toHaveLength(7);
  expect(batch.filter((row) => row.family === "lab")).toHaveLength(2);
  expect(batch.filter((row) => row.family === "clock")).toHaveLength(1);
  const files: Array<{ pixelsSha256: string; sourceRect: number[] | null }> = [];
  for (const row of batch) files.push(...row.images);
  expect(files).toHaveLength(21);
  expect(new Set(files.map((image) => image.pixelsSha256)).size).toBe(21);
  expect(files.filter((image) => image.sourceRect !== null)).toHaveLength(7);
  expect(batch.every((row) => row.category === "2d" && row.license === "CC0-1.0" && row.source.declaredNoGenerativeAi)).toBe(true);
});

for (const row of batch) {
  it("faz download do PNG com dimensões, licença e créditos: " + row.slug, async () => {
    const entry = await getAssetEntry(row.slug);
    expect(entry?.categories).toEqual(["2d"]);
    expect(entry?.license).toBe(row.license);
    expect(entry?.sourceUrl).toBe(row.sourceUrl);
    expect(entry?.downloadUrl).toBe(row.file);
    expect(entry?.previewUrl).toBe(row.preview);
    expect(entry?.author).toBe(row.author);
    const preview = await readFile("public" + row.preview);
    expect(preview.toString("ascii", 8, 12)).toBe("WEBP");
    expect(sha(preview)).toBe(row.previewSha256);
    const resp = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(resp.status).toBe(200);
    expect(resp.headers.get("content-type")).toBe("application/zip");
    const data = Buffer.from(await resp.arrayBuffer());
    expect(data).toHaveLength(row.bytes);
    expect(sha(data)).toBe(row.sha256);
    const files = unpack(data);
    expect([...files.keys()].sort()).toEqual(Object.keys(row.membersSha256).sort());
    for (const [name, hash] of Object.entries(row.membersSha256)) {
      const file = files.get(name);
      if (!file) throw Error("Membro ausente: " + name);
      expect(sha(file)).toBe(hash);
    }
    const contract = JSON.parse(files.get("manifesto.json")?.toString("utf8") ?? "{}");
    const cr = files.get("CREDITOS.txt")?.toString("utf8") ?? "";
    const lic = files.get("LICENSE.txt")?.toString("utf8") ?? "";
    expect(contract.source).toEqual(row.source);
    expect(contract.images).toEqual(row.images);
    expect(contract.layout).toEqual(row.layout);
    expect(contract.upstreamNotice).toEqual(row.upstreamNotice);
    expect(cr).toContain(row.author);
    expect(cr).toContain(row.sourceUrl);
    expect(lic).toContain("CC0 1.0 Universal");
    const readme = files.get("LEIA-ME.txt")?.toString("utf8") ?? "";
    expect(readme).toContain("Roblox Studio");
    expect(readme).toContain("Sem outra engine");

    for (const image of row.images) {
      const png = files.get(image.file);
      if (!png) throw Error("PNG ausente: " + image.file);
      expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
      expect(png.toString("ascii", 12, 16)).toBe("IHDR");
      expect(png.readUInt32BE(16)).toBe(image.width);
      expect(png.readUInt32BE(20)).toBe(image.height);
      expect(png).toHaveLength(image.bytes);
      expect(sha(png)).toBe(image.sha256);
      if (image.sourceRect) {
        const [x, y, right, bottom] = image.sourceRect;
        expect(x).toBeGreaterThanOrEqual(0);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(right).toBeLessThanOrEqual(image.sourceWidth);
        expect(bottom).toBeLessThanOrEqual(image.sourceHeight);
        expect(right - x).toBe(image.width);
        expect(bottom - y).toBe(image.height);
        expect(image.sourceSha256).not.toBe(image.sha256);
      } else {
        expect(image.sourceSha256).toBe(image.sha256);
        expect(image.sourceBytes).toBe(image.bytes);
      }
    }
    if (row.upstreamNotice) {
      const notice = files.get("AVISO-ORIGINAL.txt");
      expect(notice?.toString("utf8")).toContain("CC0");
    } else {
      expect(files.has("AVISO-ORIGINAL.txt")).toBe(false);
    }
    if (row.family === "clock") {
      expect(row.images.map((im) => im.file)).toEqual(["face.png", "horas.png", "minutos.png"]);
      expect(row.layout).toMatchObject({
        canvas: [512, 512],
        center: [256, 256],
        offsets: { face: [0, 0], horas: [243, 150], minutos: [243, 106] },
        pivots: { horas: [13, 106], minutos: [13, 150] },
      });
    }
  });
}
