import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import maps from "../../assets/curadoria-roblox-classicos-geometria-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const digest = (data: Buffer) => createHash("sha256").update(data).digest("hex");

it("documenta cinco geometrias Roblox MIT sem multiplicar setores do mesmo cenário", () => {
  expect(maps).toHaveLength(5);
  expect(new Set(maps.map((row) => row.topologySha256)).size).toBe(5);
  expect(maps.reduce((sum, row) => sum + row.partCount, 0)).toBe(12636);
  expect(new Set(maps.map((row) => row.sourceBlobGitSha)).size).toBe(5);
});

for (const row of maps) {
  it("entrega a geometria ancorada e a atribuição de " + row.slug, async () => {
    expect(row.bounds).toHaveLength(3);
    expect(row.sourceWorkspaceCandidateParts).toBeGreaterThanOrEqual(row.partCount);
    const entry = await getAssetEntry(row.slug);
    expect(entry?.license).toBe("MIT");
    expect(entry?.sourceUrl).toBe(row.sourceUrl);
    expect(entry?.author).toBe(row.author);
    expect(entry?.categories).toEqual(["maps"]);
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
