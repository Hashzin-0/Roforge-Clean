import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { it, expect } from "vitest";
import inventory from "../../assets/curadoria-vinish-vfx-navegacao-corrida-20261222.json";
const batch = inventory.items;
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha = (data: Buffer) => createHash("sha256").update(data).digest("hex");

function unpack(zip: Buffer) {
  const files = new Map<string, Buffer>();
  let p = 0;
  while (zip.readUInt32LE(p) === 0x04034b50) {
    expect(zip.readUInt16LE(p + 6) & 9).toBe(0);
    expect(zip.readUInt16LE(p + 8)).toBe(8);
    const n = zip.readUInt16LE(p + 26), len = zip.readUInt32LE(p + 18);
    const name = zip.toString("ascii", p + 30, p + 30 + n);
    expect(name).toMatch(/^(?:[a-z0-9_]+\.(?:png|json)|CREDITOS\.txt|LEIA-ME\.md|LICENSE\.txt|manifesto\.json)$/);
    expect(files.has(name)).toBe(false);
    const start = p + 30 + n + zip.readUInt16LE(p + 28);
    expect(start + len).toBeLessThan(zip.length);
    const data = inflateRawSync(zip.subarray(start, start + len), { maxOutputLength: 3_250_000 });
    expect(data.length).toBe(zip.readUInt32LE(p + 22));
    files.set(name, data);
    p = start + len;
  }
  expect(zip.readUInt32LE(p)).toBe(0x02014b50);
  return files;
}

it("registra cinco animações originais, quatro laços e um disparo", () => {
  expect(batch).toHaveLength(5);
  expect(batch.filter(x => !x.loop)).toHaveLength(1);
  expect(new Set(batch.map(x => x.sourceSheetSha256)).size).toBe(5);
  expect(inventory.pairwiseAtlasOpacity).toHaveLength(10);
  expect(Math.max(...inventory.pairwiseAtlasOpacity.map(x => x.alphaIoU))).toBeLessThan(0.65);
  expect(inventory.historicalVfx).toBeGreaterThan(200);
  expect(inventory.historicalLocalPng).toBeGreaterThan(0);
});

for (const r of batch) {
  it("entrega atlas original, preset e atribuição para " + r.slug, async () => {
    const item = await getAssetEntry(r.slug);
    expect(item?.categories).toEqual(["vfx"]);
    expect(item?.origin).toBe("external");
    expect(item?.author).toBe("vinish.dev");
    expect(item?.license).toBe("CC-BY-4.0");
    expect(item?.sourceUrl).toBe(r.sourceUrl);
    expect(item?.previewUrl).toBe(r.preview);
    const preview = await readFile("public" + r.preview);
    expect(preview.toString("ascii", 8, 12)).toBe("WEBP");
    expect(sha(preview)).toBe(r.previewSha256);
    const response = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + r.slug + "/download"), r.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    const zip = Buffer.from(await response.arrayBuffer());
    expect(zip.length).toBe(r.bytes);
    expect(sha(zip)).toBe(r.sha256);
    const members = unpack(zip);
    expect([...members.keys()].sort()).toEqual(Object.keys(r.members).sort());
    for (const [name, hash] of Object.entries(r.members)) expect(sha(members.get(name)!)).toBe(hash);
    const png = members.get(r.sheetFile)!;
    expect(sha(png)).toBe(r.sourceSheetSha256);
    expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(png.toString("ascii", 12, 16)).toBe("IHDR");
    expect([png.readUInt32BE(16), png.readUInt32BE(20), png[25]]).toEqual([512, 512, 6]);
    const meta = members.get(r.presetFile)!;
    expect(sha(meta)).toBe(r.sourceMetadataSha256);
    expect(JSON.parse(meta.toString("utf8"))).toMatchObject({ columns: 8, rows: 8, frames: 64, fps: 30, loop: r.loop });
    expect(sha(members.get("LICENSE.txt")!)).toBe(inventory.licenseSha256);
    expect(members.get("CREDITOS.txt")!.toString()).toContain(r.sourceUrl);
    expect(members.get("CREDITOS.txt")!.toString()).toContain("CC BY 4.0");
    expect(members.get("LEIA-ME.md")!.toString()).toContain("ImageRectOffset");
  });
}
