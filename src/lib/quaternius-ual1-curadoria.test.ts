import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-quaternius-ual1-acoes-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

it("distribui seis conjuntos de ações Quaternius CC0 sem contagem por variante", async () => {
  expect(batch.items).toHaveLength(6);
  const clips = batch.items.flatMap((row) => row.clips);
  expect(clips).toHaveLength(7);
  expect(new Set(clips.map((clip) => clip.motionSha256)).size).toBe(7);
  expect(clips.every((clip) => clip.seconds > 0 && clip.animatedChannels >= 10)).toBe(true);
  for (const row of batch.items) {
    const item = await getAssetEntry(row.slug);
    expect(row.bones).toBe(53);
    expect(item?.categories).toEqual(["animations"]);
    expect(item?.license).toBe("CC0-1.0");
    expect(item?.sourceUrl).toBe(batch.source.url);
    expect(item?.previewKind).toBe("none");
    expect(item?.downloadUrl).toBe(row.file);
    const res = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/zip");
    const downloaded = Buffer.from(await res.arrayBuffer());
    expect(downloaded).toHaveLength(row.bytes);
    expect(digest(downloaded)).toBe(row.sha256);
    expect(downloaded).toEqual(await readFile("public" + row.file));
    for (const file of [row.slug + ".glb", "LICENCA-CC0.txt", "LEIA-ME.md"]) {
      expect(downloaded.includes(Buffer.from(file))).toBe(true);
    }
  }
}, 30_000);
