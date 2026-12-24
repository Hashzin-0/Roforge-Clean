import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-onixgames-criaturas-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

it("entrega os seis conjuntos OnixGames como ZIPs e mantém quadros e prévias separados", async () => {
  expect(batch.items).toHaveLength(6);
  const frames = batch.items.flatMap((row) => row.frames);
  expect(frames).toHaveLength(39);
  expect(new Set(frames.map((frame) => frame.sha256)).size).toBe(39);
  for (const row of batch.items) {
    const item = await getAssetEntry(row.slug);
    if (!item) throw Error("Criatura não encontrada");
    expect(item.categories).toEqual(["2d", "animations"]);
    expect(item.license).toBe(batch.source.license);
    expect(item.sourceUrl).toBe(batch.source.url);

    const zip = await readFile(row.path);
    const preview = await readFile(row.previewPath);
    expect(digest(preview)).toBe(row.previewSha256);
    expect(preview.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(preview.readUInt32BE(16)).toBe(row.frames.length * 132);
    expect(item.previewUrl).toBe("/" + row.previewPath.replace(/^public\//, ""));

    const response = await assetDownload(
      new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"),
      row.slug,
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("content-disposition")).toMatch(/^attachment/);
    expect(response.headers.get("content-type")).toBe("application/zip");
    const bytes = Buffer.from(await response.arrayBuffer());
    expect(bytes).toHaveLength(row.bytes);
    expect(digest(bytes)).toBe(row.sha256);
    expect(bytes).toEqual(zip);
  }
}, 30_000);
