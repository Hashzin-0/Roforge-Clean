import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-kenney-mapa-urbano-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

it("registra um mapa MIT, sem contar células, partes ou o fork como novas famílias", async () => {
  expect(batch).toHaveLength(1);
  const row = batch[0]!;
  const entry = await getAssetEntry(row.slug);
  expect(entry?.categories).toEqual(["maps"]);
  expect(entry?.license).toBe("MIT");
  expect(entry?.author).toBe("Kenney");
  expect(entry?.sourceUrl).toBe(row.sourceUrl);
  expect(entry?.sourceUrl).toMatch(/sample%20map\/map\.res$/);
  expect(row.sourceCellCount).toBe(122);
  expect(row.partCount).toBe(684);
  expect(row.excludedNearDuplicate.sameCellsOf122).toBe(122);
  expect(row.roads.reciprocalEdges).toBe(61);
  expect(row.roads.components).toEqual([58, 2]);
  expect(entry?.previewUrl).toBe(row.preview);
  expect(sha(await readFile("public" + row.preview))).toBe(row.previewSha256);
});

it("entrega ZIP nativo assinado pelo manifesto e com créditos de origem", async () => {
  const row = batch[0]!;
  const req = new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download");
  const res = await assetDownload(req, row.slug);
  expect(res.status).toBe(200);
  expect(res.headers.get("content-type")).toBe("application/zip");
  const zipped = Buffer.from(await res.arrayBuffer());
  expect(zipped).toHaveLength(row.bytes);
  expect(zipped.readUInt32LE(0)).toBe(0x04034b50);
  expect(sha(zipped)).toBe(row.sha256);
  for (const name of ["Mapa.rbxmx","Layout.json","LICENSE.txt","ORIGEM-E-USO.md"]) {
    expect(zipped.includes(Buffer.from(name))).toBe(true);
  }
  expect(zipped.includes(Buffer.from(".gd"))).toBe(false);
});
