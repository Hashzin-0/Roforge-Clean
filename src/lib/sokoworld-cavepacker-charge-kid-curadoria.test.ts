import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-sokoworld-cavepacker-charge-kid-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const digest = (data: Buffer) => createHash("sha256").update(data).digest("hex");

it("conta 21 layouts distintos e não as variantes, células ou marcadores", async () => {
  expect(batch.items.filter(({ mapStyle }) => mapStyle === "sokoban")).toHaveLength(14);
  expect(batch.items.filter(({ mapStyle }) => mapStyle === "plataforma lateral")).toHaveLength(7);
  expect(new Set(batch.items.map(({ topologySha256 }) => topologySha256)).size).toBe(21);
  for (const pack of batch.packs) {
    const zip = await readFile(pack.path);
    expect(zip).toHaveLength(pack.bytes);
    expect(digest(zip)).toBe(pack.sha256);
  }
});

for (const row of batch.items) {
  it("entrega a geometria e os créditos de " + row.slug, async () => {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["maps"]);
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.author).toBe(row.author);
    expect(item?.license).toBe(row.license);
    expect(item?.remote).toEqual(row.delivery);
    if (!item?.previewUrl) throw new Error("Prévia ausente");
    expect(digest(await readFile("public" + item.previewUrl))).toBe(row.previewSha256);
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
