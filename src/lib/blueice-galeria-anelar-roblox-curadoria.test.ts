import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect,it } from "vitest";
import lot from "../../assets/curadoria-blueice-galeria-anelar-roblox-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha = (v: Buffer) => createHash("sha256").update(v).digest("hex");

it("conta uma galeria autoral MIT, não cada sala ou nível", async () => {
  expect(lot).toHaveLength(1);
  const row = lot[0]!;
  expect(row.roomCounts).toEqual([12, 12, 6]);
  expect(row.sourceCentralSides).toBe(12);
  expect(row.stairs).toBe(64);
  expect(row.doorCount).toBe(66);
  expect(row.partCount).toBe(1408);
  const entry = await getAssetEntry(row.slug);
  expect(entry?.categories).toEqual(["maps"]);
  expect(entry?.author).toBe("blueice9191");
  expect(entry?.license).toBe("MIT");
  expect(entry?.sourceUrl).toBe(row.sourceUrl);
  expect(sha(await readFile("public" + row.preview))).toBe(row.previewSha256);
});

it("serve ZIP nativo com a planta e a licença, sem incluir código da origem", async () => {
  const row = lot[0]!;
  const req = new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download");
  const rsp = await assetDownload(req,row.slug);
  expect(rsp.status).toBe(200);
  expect(rsp.headers.get("content-type")).toBe("application/zip");
  const zip = Buffer.from(await rsp.arrayBuffer());
  expect(zip).toHaveLength(row.bytes);
  expect(sha(zip)).toBe(row.sha256);
  expect(zip.readUInt32LE(0)).toBe(0x04034b50);
  for (const k of ["Mapa.rbxmx","Planta.json","LICENSE.txt","ORIGEM-E-USO.md"]) {
    expect(zip.includes(Buffer.from(k))).toBe(true);
  }
});
