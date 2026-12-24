import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import maps from "../../assets/curadoria-blockouts-3d-arquitetura-circuitos-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const digest = (data: Buffer) => createHash("sha256").update(data).digest("hex");

it("curadoria cinco layouts 3D completos dentro dos recortes declarados, sem contar os trechos de um circuito em separado", () => {
  expect(maps).toHaveLength(5);
  expect(new Set(maps.map((row) => row.geometrySha256)).size).toBe(5);
  expect(new Set(maps.map((row) => row.sourceBlobGitSha)).size).toBe(5);
  expect(maps.filter((row) => row.routeClosed)).toHaveLength(3);
  expect(maps.reduce((sum, row) => sum + row.partCount, 0)).toBe(610);
});

for (const row of maps) {
  it("entrega a geometria estática e atribuição de " + row.slug, async () => {
    const entry = await getAssetEntry(row.slug);
    expect(entry?.categories).toEqual(["maps"]);
    expect(entry?.license).toBe(row.license);
    expect(entry?.author).toBe(row.author);
    expect(entry?.sourceUrl).toBe(row.sourceUrl);
    expect(entry?.previewUrl).toBe(row.preview);
    expect(entry?.downloadUrl).toBe(row.file);
    const preview = await readFile("public" + row.preview);
    expect(digest(preview)).toBe(row.previewSha256);
    const request = new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download");
    const response = await assetDownload(request, row.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    const body = Buffer.from(await response.arrayBuffer());
    expect(body).toHaveLength(row.bytes);
    expect(body.readUInt32LE(0)).toBe(0x04034b50);
    expect(digest(body)).toBe(row.sha256);
    for (const name of Object.keys(row.memberSha256)) expect(body.includes(Buffer.from(name))).toBe(true);
  });
}
