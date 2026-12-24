import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-hernandack-hck-ui-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");

function unpack(zip: Buffer) {
  const members = new Map<string, Buffer>();
  let offset = 0;
  while (offset + 30 <= zip.length && zip.readUInt32LE(offset) === 0x04034b50) {
    expect(zip.readUInt16LE(offset + 6) & 9).toBe(0);
    expect(zip.readUInt16LE(offset + 8)).toBe(8);
    const compressed = zip.readUInt32LE(offset + 18);
    const raw = zip.readUInt32LE(offset + 22);
    const nameBytes = zip.readUInt16LE(offset + 26);
    const start = offset + 30 + nameBytes + zip.readUInt16LE(offset + 28);
    expect(start + compressed).toBeLessThanOrEqual(zip.length);
    const name = zip.toString("ascii", offset + 30, offset + 30 + nameBytes);
    expect(name).toMatch(/^(?:[a-z0-9-]+\.png|roblox-imagens\.json|CREDITOS\.txt|LEIA-ME\.txt)$/);
    expect(members.has(name)).toBe(false);
    const content = inflateRawSync(zip.subarray(start, start + compressed), { maxOutputLength: 64_000 });
    expect(content).toHaveLength(raw);
    members.set(name, content);
    offset = start + compressed;
  }
  expect(zip.readUInt32LE(offset)).toBe(0x02014b50);
  return members;
}

it("conta 5 famílias de UI e não 23 PNGs de estados/componentes internos", () => {
  expect(batch).toHaveLength(5);
  expect(new Set(batch.map((r) => r.sha256)).size).toBe(5);
  expect(new Set(batch.flatMap((r) => r.images.map((img) => img.sha256))).size).toBe(23);
  expect(new Set(batch.map((r) => r.sourceSha256)).size).toBe(1);
});

for (const row of batch) {
  it("serve PNGs por família com créditos CC BY 3.0: " + row.slug, async () => {
    const entry = await getAssetEntry(row.slug);
    expect(entry?.categories).toEqual(["ui"]);
    expect(entry?.author).toBe(row.author);
    expect(entry?.license).toBe("CC BY 3.0");
    expect(entry?.sourceUrl).toBe(row.sourceUrl);
    expect(entry?.previewUrl).toBe(row.preview);
    expect(entry?.downloadUrl).toBe(row.file);
    const preview = await readFile("public" + row.preview);
    expect(preview.toString("ascii", 8, 12)).toBe("WEBP");
    expect(sha(preview)).toBe(row.previewSha256);
    const path = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
    const res = await assetDownload(new NextRequest(path), row.slug);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/zip");
    const zip = Buffer.from(await res.arrayBuffer());
    expect(zip).toHaveLength(row.bytes);
    expect(sha(zip)).toBe(row.sha256);
    const members = unpack(zip);
    expect([...members.keys()].sort()).toEqual(Object.keys(row.membersSha256).sort());
    for (const [name, hash] of Object.entries(row.membersSha256)) {
      const bytes = members.get(name);
      if (!bytes) throw Error("Arquivo ausente: " + name);
      expect(sha(bytes)).toBe(hash);
    }
    const credit = members.get("CREDITOS.txt")?.toString("utf8");
    expect(credit).toContain("HCK UI Set #1 2D");
    expect(credit).toContain(row.sourceUrl);
    expect(credit).toContain(row.licenseUrl);
    const config = JSON.parse(members.get("roblox-imagens.json")?.toString("utf8") ?? "{}");
    expect(config.originalSha256).toBe(row.sourceSha256);
    expect(config.uploadRequired).toBe(true);
    expect(config.roblox.imageIDs).toEqual([]);
    expect(config.sprites).toEqual(row.images);
    for (const img of row.images) {
      const png = members.get(img.file);
      if (!png) throw Error("PNG ausente: " + img.file);
      expect(sha(png)).toBe(img.sha256);
      expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
      expect(png.toString("ascii", 12, 16)).toBe("IHDR");
      expect(png.readUInt32BE(16)).toBe(img.width);
      expect(png.readUInt32BE(20)).toBe(img.height);
      expect(png[25]).toBe(6);
      if (img.sliceCenterXYXY) {
        const [left, top, right, bottom] = img.sliceCenterXYXY;
        expect(0 < left && left < right && right < img.width).toBe(true);
        expect(0 < top && top < bottom && bottom < img.height).toBe(true);
      }
    }
  });
}
