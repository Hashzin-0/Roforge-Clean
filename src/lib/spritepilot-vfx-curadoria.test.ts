import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-spritepilot-vfx-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("entrega efeitos SpritePilot com faixas e cadência informadas", async () => {
  const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
  expect(batch).toHaveLength(18);
  expect(new Set(batch.map(row => row.sourceRgbaSha256)).size).toBe(18);
  expect(batch.reduce((sum, row) => sum + row.frames, 0)).toBe(213);
  for (const row of batch) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["vfx"]);
    expect(item?.author).toBe("SpritePilot");
    expect(item?.license).toBe("CC0-1.0");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.previewUrl).toBe(row.preview);
    expect(item?.downloadUrl).toBe(row.file);
    const gif = await readFile("public" + row.preview);
    expect(gif.subarray(0, 6).toString()).toMatch(/^GIF8[79]a$/);
    expect(sha(gif)).toBe(row.previewSha256);
    const bytes = await readFile("public" + row.file);
    expect(bytes).toHaveLength(row.bytes);
    expect(sha(bytes)).toBe(row.sha256);
    for (const file of [row.sheet, "ANIMACAO.json", "LICENSE.txt", "ORIGEM.md"]) {
      expect(bytes.includes(Buffer.from(file))).toBe(true);
    }
    const response = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    expect(sha(Buffer.from(await response.arrayBuffer()))).toBe(row.sha256);
  }
}, 30000);
