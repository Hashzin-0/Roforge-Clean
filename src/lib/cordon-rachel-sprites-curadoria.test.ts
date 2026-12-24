import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-cordon-rachel-sprites-20261222.json";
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
    expect(name).toMatch(/^(?:[a-z0-9._-]+\.png|sprites\.json|CREDITOS\.txt|LEIA-ME\.txt|LICENSE\.txt|LICENCA-CC-BY-4\.0\.txt)$/);
    expect(files.has(name)).toBe(false);
    const member = inflateRawSync(data.subarray(start, start + compressed), { maxOutputLength: 2_000_000 });
    expect(member).toHaveLength(raw);
    files.set(name, member);
    offset = start + compressed;
  }
  expect(data.readUInt32LE(offset)).toBe(0x02014b50);
  return files;
}

it("conta 21 recursos distintos e não 24 PNGs de folhas/estados", () => {
  expect(batch).toHaveLength(21);
  expect(batch.filter((row) => row.category === "2d")).toHaveLength(19);
  expect(batch.filter((row) => row.category === "ui")).toHaveLength(2);
  expect(batch.filter((row) => row.family === "cordon")).toHaveLength(10);
  expect(batch.filter((row) => row.family === "rachel")).toHaveLength(11);
  expect(new Set(batch.flatMap((row) => row.images.map((img) => img.sha256))).size).toBe(24);
});

for (const row of batch) {
  it("serve o ZIP com PNGs originais, licença e autoria: " + row.slug, async () => {
    const entry = await getAssetEntry(row.slug);
    expect(entry?.categories).toEqual([row.category]);
    expect(entry?.license).toBe(row.license);
    expect(entry?.sourceUrl).toBe(row.sourceUrl);
    expect(entry?.previewUrl).toBe(row.preview);
    expect(entry?.downloadUrl).toBe(row.file);
    expect(entry?.author).toBe(row.author);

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
    const sheet = JSON.parse(files.get("sprites.json")?.toString("utf8") ?? "{}");
    expect(sheet.license).toBe(row.license);
    expect(sheet.licenseUrl).toBe(row.licenseUrl);
    expect(sheet.originalPngs).toEqual(row.images);
    expect(sheet.credit).toEqual(row.credits);
    const lic = files.get("LICENSE.txt")?.toString("utf8") ?? "";
    if (row.family === "rachel") {
      expect(lic).toContain("Creative Commons Attribution 4.0 International License");
      expect(files.get("LICENCA-CC-BY-4.0.txt")?.toString("utf8")).toContain("Attribution 4.0 International");
    } else {
      expect(lic).toContain("CC0 1.0 Universal");
      expect(files.has("LICENCA-CC-BY-4.0.txt")).toBe(false);
      expect(row.credits.every((c) => /^201[78]-/.test(c.date))).toBe(true);
    }
    const attribution = files.get("CREDITOS.txt")?.toString("utf8") ?? "";
    expect(attribution).toContain(row.author);
    expect(attribution).toContain(row.sourceUrl);
    for (const image of row.images) {
      const png = files.get(image.member);
      if (!png) throw Error("Ausente PNG: " + image.member);
      expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
      expect(png.toString("ascii", 12, 16)).toBe("IHDR");
      expect(png.readUInt32BE(16)).toBe(image.width);
      expect(png.readUInt32BE(20)).toBe(image.height);
      expect(png).toHaveLength(image.bytes);
      expect(sha(png)).toBe(image.sha256);
      expect(createHash("sha1").update(Buffer.from("blob " + png.length + "\0")).update(png).digest("hex")).toBe(image.gitBlob);
    }
  });
}
