import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-subspace-retro-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";
import { fetchAssetChunk } from "./server/asset-fetch";

const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

it("serve os 18 sons SubspaceAudio CC0 como WAVs originais", async () => {
  expect(batch.items).toHaveLength(18);
  expect(new Set(batch.items.map((r) => r.pcmSha256)).size).toBe(18);
  expect(batch.packs).toHaveLength(3);
  for (const pack of batch.packs) {
    const bytes = await readFile(pack.path);
    expect(bytes).toHaveLength(pack.bytes);
    expect(digest(bytes)).toBe(pack.sha256);
  }
  for (const row of batch.items) {
    const item = await getAssetEntry(row.slug);
    if (item?.remote?.provider !== "member") throw Error("Som indisponível");
    expect(item.categories).toEqual(["sfx"]);
    expect(item.sourceUrl).toBe(batch.source.sourceUrl);
    expect(item.license).toBe(batch.source.license);
    expect(item.remote).toEqual(row.delivery);
    const url = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
    const preview = await assetDownload(new NextRequest(url + "?preview=1"), row.slug);
    const download = await assetDownload(new NextRequest(url), row.slug);
    expect(preview.status).toBe(200);
    expect(download.status).toBe(200);
    expect(preview.headers.get("content-disposition")).toMatch(/^inline/);
    expect(download.headers.get("content-disposition")).toMatch(/^attachment/);
    expect(download.headers.get("content-type")).toBe("audio/wav");
    const orig = Buffer.from(await download.arrayBuffer());
    expect(orig.toString("ascii", 0, 4)).toBe("RIFF");
    expect(orig.toString("ascii", 8, 12)).toBe("WAVE");
    expect(orig).toHaveLength(row.originalBytes);
    expect(digest(orig)).toBe(row.originalSha256);
    expect(Buffer.from(await preview.arrayBuffer())).toEqual(orig);
    let offset: number | null = 0;
    const parts: Buffer[] = [];
    while (offset !== null) {
      const chunk: Awaited<ReturnType<typeof fetchAssetChunk>> = await fetchAssetChunk(item, offset);
      expect(chunk.sha256).toBe(row.originalSha256);
      parts.push(Buffer.from(chunk.data, "base64"));
      offset = chunk.nextOffset;
    }
    expect(Buffer.concat(parts)).toEqual(orig);
  }
}, 35_000);
