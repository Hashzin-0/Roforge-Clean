import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-arquitetura-estatica-dio-arnklit-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const digest = (data: Buffer) => createHash("sha256").update(data).digest("hex");

it("mantém oito famílias estruturais e dois mapas sem contar divisões ou arquivos de precisão como itens novos", () => {
  expect(batch.items.filter((row) => row.category === "3d")).toHaveLength(8);
  expect(batch.items.filter((row) => row.category === "maps")).toHaveLength(2);
  expect(batch.items.filter((row) => row.metadata.assetType === "RBXMX")).toHaveLength(4);
  expect(batch.items.filter((row) => row.metadata.assetType === "Terrain Heightmap")).toHaveLength(1);
  expect(new Set(batch.items.map((row) => row.sha256)).size).toBe(10);
});

for (const row of batch.items) {
  it("confere a atribuição e o download de " + row.slug, async () => {
    const entry = await getAssetEntry(row.slug);
    expect(entry?.categories).toEqual([row.category]);
    expect(entry?.license).toBe(row.license);
    expect(entry?.author).toBe(row.author);
    expect(entry?.sourceUrl).toBe(row.sourceUrl);
    expect(entry?.previewUrl).toBe(row.previewUrl);
    expect(entry?.downloadUrl).toBe(row.downloadUrl);
    expect(digest(await readFile("public" + row.previewUrl))).toBe(row.previewSha256);
    const request = new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download");
    const response = await assetDownload(request, row.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    const body = Buffer.from(await response.arrayBuffer());
    expect(body).toHaveLength(row.bytes);
    expect(body.readUInt32LE(0)).toBe(0x04034b50);
    expect(digest(body)).toBe(row.sha256);
    for (const member of Object.keys(row.memberSha256)) expect(body.includes(Buffer.from(member))).toBe(true);
  });
}
