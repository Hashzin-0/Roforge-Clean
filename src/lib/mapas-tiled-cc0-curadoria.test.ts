import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-mapas-tiled-cc0-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const digest = (data: Buffer) => createHash("sha256").update(data).digest("hex");

it("entrega a sala estática CC0 com perímetro e vão de porta", async () => {
  expect(batch).toHaveLength(1);
  const [row] = batch;
  expect(row.solidCells).toBe(35);
  expect(row.partCount).toBeGreaterThan(4);
  const entry = await getAssetEntry(row.slug);
  expect(entry?.categories).toEqual(["maps"]);
  expect(entry?.sourceUrl).toBe(row.sourceUrl);
  expect(entry?.license).toBe(row.license);
  expect(entry?.downloadUrl).toBe(row.file);
  expect(entry?.previewUrl).toBe(row.preview);
  expect(digest(await readFile("public" + row.preview))).toBe(row.previewSha256);
  const response = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
  expect(response.status).toBe(200);
  const zip = Buffer.from(await response.arrayBuffer());
  expect(zip.readUInt32LE(0)).toBe(0x04034b50);
  expect(digest(zip)).toBe(row.sha256);
  for (const name of Object.keys(row.memberSha256)) expect(zip.includes(Buffer.from(name))).toBe(true);
});
