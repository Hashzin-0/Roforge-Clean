import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-pixelfrog-movimentos-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { fetchAssetChunk } from "./server/asset-fetch";
import { assetDownload } from "./server/catalog-domain-api";

const hash = (b: Buffer) => createHash("sha256").update(b).digest("hex");

it("conta famílias em vez de quadros e verifica o arquivo inteiro", async () => {
  const buffer = await readFile(batch.pack.path);
  expect(buffer.length).toBe(batch.pack.bytes);
  expect(hash(buffer)).toBe(batch.pack.sha256);
  expect(batch.items).toHaveLength(16);
  expect(new Set(batch.items.map((family) => family.sha256)).size).toBe(16);
  const clips = batch.items.flatMap((family) => family.clips);
  expect(new Set(clips.map((clip) => clip.sha256)).size).toBe(56);
  expect(clips.reduce((n, clip) => n + clip.frames, 0)).toBe(391);
});

for (const row of batch.items) {
  it("entrega animação fatiada com origem e prévia WebP: " + row.slug, async () => {
    const entry = await getAssetEntry(row.slug);
    if (entry?.remote?.provider !== "member") throw new Error("Família ausente");
    expect(entry.categories).toEqual(["animations", "2d"]);
    expect(entry.sourceUrl).toBe(batch.sources[row.sourceIndex].sourceUrl);
    expect(entry.license).toBe("CC-BY-4.0");
    expect(entry.previewUrl).toBe(row.previewUrl);
    const preview = await readFile("public" + row.previewUrl);
    expect(preview.toString("ascii", 8, 12)).toBe("WEBP");
    expect(preview.indexOf("ANIM")).toBeGreaterThan(0);
    expect(hash(preview)).toBe(row.previewSha256);
    const result = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(result.status).toBe(200);
    expect(result.headers.get("content-type")).toBe("application/zip");
    const data = Buffer.from(await result.arrayBuffer());
    expect(data.length).toBe(row.bytes);
    expect(hash(data)).toBe(row.sha256);
    expect(data.indexOf("CREDITOS.txt")).toBeGreaterThan(0);
    expect(data.indexOf("clips.json")).toBeGreaterThan(0);
    const chunk = await fetchAssetChunk(entry, 0);
    expect(chunk.nextOffset).toBeNull();
    expect(hash(Buffer.from(chunk.data, "base64"))).toBe(row.sha256);
  });
}
