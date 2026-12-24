import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import lot from "../../assets/curadoria-cashew-transicao-relogio-roblox-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha = (value: Buffer) => createHash("sha256").update(value).digest("hex");

it("mantém a origem Godot no histórico e registra somente um porte para ImageLabel", async () => {
  expect(lot.items).toHaveLength(1);
  const [row] = lot.items;
  expect(row?.portability).toMatchObject({
    historicalEngine: "Godot 4",
    legacyRobloxCompatible: false,
    StudioRuntimeTested: false,
    compatibleDeliverablesAdded: 1,
    newFamilyCount: 0,
  });
  expect(row?.layout).toMatchObject({ states: 64, imageRectSize: [112, 63] });
  const origin = await getAssetEntry(row!.portOf);
  const port = await getAssetEntry(row!.slug);
  expect(origin?.categories).toEqual(["shaders"]);
  expect(origin?.sourceUrl).toBe(row!.historicalFork);
  expect(port?.categories).toEqual(["ui"]);
  expect(port?.license).toBe("CC0-1.0");
  expect(port?.author).toBe("Cashew OldDew");
  expect(port?.sourceUrl).toBe(row?.sourceUrl);
  expect(sha(await readFile("public" + row!.preview))).toBe(row!.previewSha256);
});

it("serve apenas atlas, índice de recortes, licença e instruções no ZIP de v3.5", async () => {
  const row = lot.items[0]!;
  const req = new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download");
  const res = await assetDownload(req, row.slug);
  expect(res.status).toBe(200);
  expect(res.headers.get("content-type")).toBe("application/zip");
  const zip = Buffer.from(await res.arrayBuffer());
  expect(zip).toHaveLength(row.bytes);
  expect(sha(zip)).toBe(row.sha256);
  expect(zip.readUInt32LE(0)).toBe(0x04034b50);
  for (const name of ["AtlasRelogio.png", "Quadros.json", "CC0-1.0.txt", "ORIGEM-E-USO.md"]) {
    expect(zip.includes(Buffer.from(name))).toBe(true);
  }
  expect(zip.includes(Buffer.from(".gdshader"))).toBe(false);
});
