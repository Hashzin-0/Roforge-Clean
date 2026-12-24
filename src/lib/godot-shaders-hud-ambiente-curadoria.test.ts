import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-godot-shaders-hud-ambiente-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

it("registra shaders com fontes e licenças distintas, sem prometer compatibilidade Roblox", async () => {
  expect(batch.items).toHaveLength(9);
  expect(new Set(batch.items.map((x) => x.sourceSha256)).size).toBe(9);
  expect(new Set(batch.items.map((x) => x.author)).size).toBe(9);
  expect(new Set(batch.items.map((x) => x.shaderType))).toEqual(new Set(["canvas_item", "spatial", "sky", "fog"]));
  for (const row of batch.items) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["shaders"]);
    expect(item?.author).toBe(row.author);
    expect(item?.license).toBe(row.license);
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.description).toContain("não é um shader nativo Roblox");
    expect(Object.keys(row.files).sort()).toEqual(["LICENSE.txt", "README.md", "shader.gdshader"]);
  }
});

it("entrega arquivos ZIP contendo apenas shader, licença e instruções", async () => {
  for (const row of batch.items) {
    const b = await readFile("public" + row.bundle.path);
    expect(b.readUInt32LE(0)).toBe(0x04034b50);
    expect(b).toHaveLength(row.bundle.bytes);
    expect(sha(b)).toBe(row.bundle.sha256);
    if (row === batch.items[0] || row === batch.items.at(-1)) {
      const response = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
      expect(response.status).toBe(200);
      expect(sha(Buffer.from(await response.arrayBuffer()))).toBe(row.bundle.sha256);
    }
  }
}, 30_000);
