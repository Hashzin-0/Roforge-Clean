import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-vfx-transicoes-e-ambiente.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");

it("agrupa 147 quadros em sete famílias CC0 de três fontes primárias", () => {
  expect(batch.items).toHaveLength(7);
  expect(batch.items.reduce((sum, item) => sum + item.clip.count, 0)).toBe(147);
  expect(new Set(batch.items.map(item => item.provenance.page)).size).toBe(3);
  expect(batch.verification.curatedFamilies).toBeGreaterThanOrEqual(178);
  for (const item of batch.items) {
    const c = item.clip;
    expect(item.provenance.license).toBe("CC0-1.0");
    expect(item.provenance.licenseUrl).toBe("https://creativecommons.org/publicdomain/zero/1.0/");
    expect(item.provenance.pageSHA256).toMatch(/^[a-f0-9]{64}$/);
    expect(c.frames).toHaveLength(c.count);
    expect(c.roblox.ImageRectSize).toEqual([c.cellWidth, c.cellHeight]);
    expect(c.atlasWidth).toBe(c.columns * c.cellWidth);
    expect(c.atlasHeight).toBe(c.rows * c.cellHeight);
    expect(Math.max(c.atlasWidth, c.atlasHeight)).toBeLessThanOrEqual(1024);
    expect(new Set(c.frames.map(frame => frame.rgbaSHA256)).size).toBeGreaterThanOrEqual(5);
    for (const [index, frame] of c.frames.entries()) {
      expect(frame.index).toBe(index);
      expect(frame.x).toBe((index % c.columns) * c.cellWidth);
      expect(frame.y).toBe(Math.floor(index / c.columns) * c.cellHeight);
      expect(frame.x + c.cellWidth).toBeLessThanOrEqual(c.atlasWidth);
      expect(frame.y + c.cellHeight).toBeLessThanOrEqual(c.atlasHeight);
      expect(frame.alphaSHA256).toMatch(/^[a-f0-9]{64}$/);
    }
  }
});

for (const item of batch.items) {
  it("serve o atlas RGBA inerte e a prévia de " + item.slug, async () => {
    expect(await getAssetEntry(item.slug)).toMatchObject({ author: item.provenance.author, categories: ["vfx"], sourceUrl: item.provenance.page, license: "CC0-1.0", sizeBytes: item.length, previewUrl: item.preview, downloadUrl: item.download });
    const response = await assetDownload(new NextRequest("https://roforge.local/api/v3.5/assets/" + item.slug + "/download"), item.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/png");
    const bytes = Buffer.from(await response.arrayBuffer());
    expect(bytes.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(bytes.readUInt32BE(16)).toBe(item.clip.atlasWidth);
    expect(bytes.readUInt32BE(20)).toBe(item.clip.atlasHeight);
    expect(bytes[24]).toBe(8);
    expect(bytes[25]).toBe(6);
    expect(bytes.length).toBe(item.length);
    expect(sha(bytes)).toBe(item.sha256);
    const preview = await readFile("public" + item.preview);
    expect(preview.toString("ascii", 8, 12)).toBe("WEBP");
    expect(sha(preview)).toBe(item.previewSHA256);
  });
}
