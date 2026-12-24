import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-oga-parallax-diverso-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

it("entrega cinco capas 16:9 com origens distintas das composições", async () => {
  expect(batch.items).toHaveLength(5);
  expect(batch.sources).toHaveLength(2);
  expect(batch.items.filter((row) => row.license === "CC-BY-4.0")).toHaveLength(4);
  expect(batch.items.flatMap((row) => row.layers)).toHaveLength(35);
  expect(new Set(batch.items.map((row) => row.previewSha256)).size).toBe(5);
  for (const row of batch.items) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["banners"]);
    expect(item?.license).toBe(row.license);
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.previewUrl).toBe("/" + row.previewPath.replace(/^public\//, ""));
    const preview = await readFile(row.previewPath);
    expect(digest(preview)).toBe(row.previewSha256);
    expect(preview.toString("hex", 0, 8)).toBe("89504e470d0a1a0a");
    expect(preview.readUInt32BE(16)).toBe(row.width);
    expect(preview.readUInt32BE(20)).toBe(row.height);
    expect(row.width * 9).toBe(row.height * 16);

    const req = new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download");
    const response = await assetDownload(req, row.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    const bytes = Buffer.from(await response.arrayBuffer());
    expect(bytes).toHaveLength(row.bytes);
    expect(digest(bytes)).toBe(row.sha256);
    expect(bytes).toEqual(await readFile(row.path));
  }
}, 35_000);
