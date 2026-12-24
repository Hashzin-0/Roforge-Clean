import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import lot from "../../assets/curadoria-atmosferas-cc0-roblox-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha = (value: Buffer) => createHash("sha256").update(value).digest("hex");

it("conta três famílias de atmosfera CC0, não os quadros ou as prévias", async () => {
  expect(lot.items).toHaveLength(3);
  expect(new Set(lot.items.map((row) => row.slug)).size).toBe(3);
  expect(lot.items.map((row) => [row.layout.layout, row.layout.frames])).toEqual([
    ["Grid8x8", 64], ["Grid8x8", 64], ["None", 1],
  ]);
  expect(lot.items.map((row) => row.author)).toEqual(["Thomas Iché", "Thomas Iché", "LFA"]);

  for (const row of lot.items) {
    const entry = await getAssetEntry(row.slug);
    expect(entry?.categories).toEqual(["vfx"]);
    expect(entry?.author).toBe(row.author);
    expect(entry?.license).toBe("CC0-1.0");
    expect(entry?.sourceUrl).toBe(row.sourceUrl);
    expect(sha(await readFile("public" + row.preview))).toBe(row.previewSha256);
  }
});

it("serve os ZIPs verificados pelo download v3.5 com imagem, layout e direitos", async () => {
  for (const row of lot.items) {
    const req = new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download");
    const res = await assetDownload(req, row.slug);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/zip");
    const zip = Buffer.from(await res.arrayBuffer());
    expect(zip).toHaveLength(row.bytes);
    expect(sha(zip)).toBe(row.sha256);
    expect(zip.readUInt32LE(0)).toBe(0x04034b50);
    for (const name of ["Textura.png", "Layout.json", "CC0-1.0.txt", "ORIGEM-E-USO.md"]) {
      expect(zip.includes(Buffer.from(name))).toBe(true);
    }
  }
});
