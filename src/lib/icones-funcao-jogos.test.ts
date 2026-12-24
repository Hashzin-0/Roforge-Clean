import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-icones-funcao-jogos-20261222.json";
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
    expect(name).toMatch(/^(?:[a-z0-9-]+\.(?:png|svg)|icon\.json|CREDITOS\.txt|LEIA-ME\.txt|LICENSE\.txt)$/);
    expect(files.has(name)).toBe(false);
    const member = inflateRawSync(data.subarray(start, start + compressed), { maxOutputLength: 400_000 });
    expect(member).toHaveLength(raw);
    files.set(name, member);
    offset = start + compressed;
  }
  expect(data.readUInt32LE(offset)).toBe(0x02014b50);
  return files;
}

it("conta funções, não estados, paletas, tamanhos ou degraus repetidos", () => {
  expect(batch).toHaveLength(31);
  expect(new Set(batch.map((row) => row.slug)).size).toBe(31);
  expect(new Set(batch.flatMap((row) => row.originalExcerpts.map((image) => image.exportSha256))).size).toBe(36);
  expect(batch.filter((row) => row.family === "rhos")).toHaveLength(3);
  expect(batch.every((row) => row.category === "icons")).toBe(true);
});

for (const row of batch) {
  it("faz download do ícone com proveniência e arquivos estáticos: " + row.slug, async () => {
    const entry = await getAssetEntry(row.slug);
    expect(entry?.categories).toEqual(["icons"]);
    expect(entry?.sourceUrl).toBe(row.sourceUrl);
    expect(entry?.author).toBe(row.author);
    expect(entry?.license).toBe(row.license);
    expect(entry?.previewUrl).toBe(row.preview);
    expect(entry?.downloadUrl).toBe(row.file);
    const preview = await readFile("public" + row.preview);
    expect(preview.toString("ascii", 8, 12)).toBe("WEBP");
    expect(sha(preview)).toBe(row.previewSha256);
    const route = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
    const response = await assetDownload(new NextRequest(route), row.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    const data = Buffer.from(await response.arrayBuffer());
    expect(data).toHaveLength(row.bytes);
    expect(sha(data)).toBe(row.sha256);
    const files = unpack(data);
    expect([...files.keys()].sort()).toEqual(Object.keys(row.membersSha256).sort());
    for (const [name, hash] of Object.entries(row.membersSha256)) {
      const value = files.get(name);
      if (!value) throw Error("Arquivo ausente: " + name);
      expect(sha(value)).toBe(hash);
    }
    const card = JSON.parse(files.get("icon.json")?.toString("utf8") ?? "{}");
    for (const key of ["author", "license", "licenseUrl", "sourceLicenseUrl", "sourceCommit", "sourceUrl", "originalExcerpts"] as const) {
      expect(card[key]).toEqual(row[key]);
    }
    const cr = files.get("CREDITOS.txt")?.toString("utf8") ?? "";
    const lic = files.get("LICENSE.txt")?.toString("utf8") ?? "";
    expect(cr).toContain(row.author);
    expect(cr).toContain(row.sourceUrl);
    if (row.license === "CC-BY-4.0") {
      expect(lic).toContain("Creative Commons Attribution 4.0 International");
      expect(cr).toContain("Menu dialogs and icons");
    } else if (row.license === "MIT") {
      expect(lic).toContain("MIT License");
      expect(lic).toContain("Markus Ölhafen");
    } else {
      expect(lic).toContain("CC0 1.0 Universal");
    }
    for (const image of row.originalExcerpts) {
      expect(image.originalSha256).toMatch(/^[a-f0-9]{64}$/);
      const png = files.get(image.member);
      if (!png) throw Error("Ausente PNG: " + image.member);
      expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
      expect(png.toString("ascii", 12, 16)).toBe("IHDR");
      expect(png.readUInt32BE(16)).toBe(image.width);
      expect(png.readUInt32BE(20)).toBe(image.height);
      expect(sha(png)).toBe(image.exportSha256);
      if ("cropXYXY" in image) {
        const [x1, y1, x2, y2] = image.cropXYXY;
        expect([x2 - x1, y2 - y1]).toEqual([image.width, image.height]);
      } else if ("svgMember" in image) {
        const svg = files.get(image.svgMember);
        if (!svg) throw Error("Ausente SVG saneado");
        expect(sha(svg)).toBe(image.svgSha256);
        const safe = svg.toString("utf8");
        expect(safe).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
        expect(safe).not.toMatch(/<!|\b(?:on[a-z]+|href|src|class|style)=|\burl\s*\(|<(?:script|use|text|style|filter|animate|foreignObject|image)\b/i);
      } else {
        throw Error("Origem ausente");
      }
    }
  });
}
