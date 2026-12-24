import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-sprites-folclore-visual-e-plataforma-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha = (v: Buffer) => createHash("sha256").update(v).digest("hex");
function members(data: Buffer) {
  let pos = 0;
  const res = new Map<string, Buffer>();
  while (pos + 30 <= data.length && data.readUInt32LE(pos) === 0x04034b50) {
    const compressed = data.readUInt32LE(pos + 18), size = data.readUInt32LE(pos + 22);
    const fn = data.readUInt16LE(pos + 26), start = pos + 30 + fn + data.readUInt16LE(pos + 28);
    expect(data.readUInt16LE(pos + 8)).toBe(8);
    expect(data.readUInt16LE(pos + 6) & 9).toBe(0);
    expect(start + compressed).toBeLessThanOrEqual(data.length);
    const name = data.toString("ascii", pos + 30, pos + 30 + fn);
    expect(name).toMatch(/^[a-zA-Z0-9-]+\.(?:png|json|txt)$/);
    expect(res.has(name)).toBe(false);
    const file = inflateRawSync(data.subarray(start, start + compressed), { maxOutputLength: 350_000 });
    expect(file).toHaveLength(size);
    res.set(name, file);
    pos = start + compressed;
  }
  expect(data.readUInt32LE(pos)).toBe(0x02014b50);
  return res;
}

it("conta famílias sem multiplicar poses, quadros ou variantes de gelo", () => {
  expect(batch).toHaveLength(11);
  expect(new Set(batch.map(r => r.author)).size).toBe(4);
  expect(batch.reduce((total, r) => total + r.images.length, 0)).toBe(12);
  expect(new Set(batch.flatMap(r => r.images.map(i => i.pixelsSha256))).size).toBe(12);
});

for (const r of batch) {
  it("entrega o ZIP original-curado de " + r.slug, async () => {
    const entry = await getAssetEntry(r.slug);
    expect(entry).toMatchObject({ categories: ["2d"], origin: "external", sourceUrl: r.sourceUrl, author: r.author, downloadUrl: r.file, license: "CC0-1.0", previewUrl: r.preview, sizeBytes: r.bytes });
    expect(sha(await readFile("public" + r.preview))).toBe(r.previewSha256);
    const response = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + r.slug + "/download"), r.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    const bytes = Buffer.from(await response.arrayBuffer());
    expect(sha(bytes)).toBe(r.sha256);
    const zip = members(bytes);
    expect([...zip.keys()].sort()).toEqual(Object.keys(r.membersSha256).sort());
    for (const [name, hash] of Object.entries(r.membersSha256)) {
      const item = zip.get(name);
      if (!item) throw Error(name);
      expect(sha(item)).toBe(hash);
    }
    expect(zip.get("LICENSE.txt")?.toString()).toContain("CC0 1.0 Universal");
    expect(zip.get("CREDITOS.txt")?.toString()).toContain(r.author);
    expect(zip.get("LEIA-ME.txt")?.toString()).toContain("Roblox Studio");
    expect(JSON.parse(zip.get("manifesto.json")!.toString()).images).toEqual(r.images);
    for (const i of r.images) {
      const data = zip.get(i.file)!;
      expect(data.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
      expect([data.readUInt32BE(16), data.readUInt32BE(20)]).toEqual(i.size);
      expect(sha(data)).toBe(i.sha256);
      expect(r.license).toBe("CC0-1.0");
      expect(r.sourceUrl).toMatch(/^https:\/\//);
      if (i.cropXYXY === null) expect(i.sha256).toBe(i.sourceSha256);
    }
    expect(r.declaredNoGenerativeAi).toBe(true);
    if (r.family === "toad") {
      expect(r.images[0].sourceSize).toEqual([576, 768]);
      expect(r.images[0].cropXYXY).toEqual([0, 0, 288, 384]);
      expect(r.images[0].size).toEqual([288, 384]);
      expect(r.images[0].sourceSha256).not.toBe(r.images[0].sha256);
      expect(zip.get("LEIA-ME.txt")?.toString()).toContain("48 × 96");
    }
    if (r.family === "klast" || r.family === "js") {
      expect(zip.get("AVISO-ORIGINAL.txt")?.toString()).toContain("CC0");
    }
    if (r.family === "kami") {
      expect(r.images).toHaveLength(2);
      expect(r.images.map(i => i.size)).toEqual([[64, 64], [64, 64]]);
    }
  });
}
