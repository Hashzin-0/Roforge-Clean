import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-oga-interface-terminal-gotica-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";
import { fetchAssetChunk } from "./server/asset-fetch";

const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

it("serve quinze famílias UI e UX CC0 sem multiplicar os estados", async () => {
  expect(batch.items).toHaveLength(15);
  expect(batch.items.filter((row) => row.category === "ui")).toHaveLength(12);
  const frames = batch.items.flatMap((row) => row.bitmaps);
  expect(frames).toHaveLength(34);
  expect(new Set(frames.map((row) => row.rgbaSha256)).size).toBe(34);
  for (const container of batch.packs) {
    const bytes = await readFile(container.path);
    expect(bytes).toHaveLength(container.bytes);
    expect(digest(bytes)).toBe(container.sha256);
  }
  for (const row of batch.items) {
    const entry = await getAssetEntry(row.slug);
    if (entry?.remote?.provider !== "member") throw Error("Família indisponível");
    expect(entry.categories).toEqual([row.category]);
    expect(entry.sourceUrl).toBe(row.sourceUrl);
    expect(entry.license).toBe("CC0-1.0");
    expect(entry.remote).toEqual(row.delivery);
    expect(entry.previewUrl).toBe("/" + row.previewPath.replace(/^public\//, ""));
    const preview = await readFile(row.previewPath);
    expect(preview.toString("ascii", 8, 12)).toBe("WEBP");
    expect(digest(preview)).toBe(row.previewSha256);
    const url = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
    const download = await assetDownload(new NextRequest(url), row.slug);
    expect(download.status).toBe(200);
    expect(download.headers.get("content-type")).toBe("application/zip");
    const zip = Buffer.from(await download.arrayBuffer());
    expect(zip.readUInt32LE(0)).toBe(0x04034b50);
    expect(digest(zip)).toBe(row.delivery.sha256);
    expect(zip.includes(Buffer.from("LEIA-ME.txt"))).toBe(true);
    for (const frame of row.bitmaps) expect(zip.includes(Buffer.from(frame.member))).toBe(true);
    const pieces: Buffer[] = [];
    let offset: number | null = 0;
    while (offset !== null) {
      const chunk = await fetchAssetChunk(entry, offset);
      expect(chunk.sha256).toBe(row.delivery.sha256);
      pieces.push(Buffer.from(chunk.data, "base64"));
      offset = chunk.nextOffset;
    }
    expect(Buffer.concat(pieces)).toEqual(zip);
  }
}, 40_000);
