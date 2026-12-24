import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-quaternius-ual2-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";
import { fetchAssetChunk } from "./server/asset-fetch";

const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

it("confere os clipes distintos e os arquivos de transporte UAL2", async () => {
  expect(batch.items).toHaveLength(14);
  const clips = batch.items.flatMap((row) => row.clips);
  expect(clips).toHaveLength(19);
  expect(new Set(clips.map((clip) => clip.motionSha256)).size).toBe(19);
  for (const pack of batch.packs) {
    const bytes = await readFile(pack.path);
    expect(bytes).toHaveLength(pack.bytes);
    expect(digest(bytes)).toBe(pack.sha256);
  }
});

for (const row of batch.items) {
  it(`entrega, pré-visualiza e recompõe ${row.slug}`, async () => {
    const entry = await getAssetEntry(row.slug);
    if (entry?.remote?.provider !== "member") throw Error("GLB indisponível");
    expect(entry.categories).toEqual(["animations"]);
    expect(entry.license).toBe(batch.source.license);
    expect(entry.sourceUrl).toBe(batch.source.url);
    expect(entry.remote).toEqual(row.delivery);
    const url = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
    const download = await assetDownload(new NextRequest(url), row.slug);
    const preview = await assetDownload(new NextRequest(url + "?preview=1"), row.slug);
    expect(download.status).toBe(200);
    expect(preview.status).toBe(200);
    expect(download.headers.get("content-type")).toBe("model/gltf-binary");
    expect(download.headers.get("content-disposition")).toMatch(/^attachment/);
    expect(preview.headers.get("content-disposition")).toMatch(/^inline/);
    const glb = Buffer.from(await download.arrayBuffer());
    expect(glb.toString("ascii", 0, 4)).toBe("glTF");
    expect(glb.readUInt32LE(8)).toBe(glb.length);
    expect(digest(glb)).toBe(row.delivery.sha256);
    expect(digest(Buffer.from(await preview.arrayBuffer()))).toBe(row.delivery.sha256);
    const doc = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString()) as {
      animations: Array<{ name: string }>;
      skins: Array<{ joints: number[] }>;
      asset: { extras: { license: string } };
    };
    expect(doc.animations.map((animation) => animation.name)).toEqual(row.clips.map((c) => c.name));
    expect(doc.skins[0].joints).toHaveLength(65);
    expect(doc.asset.extras.license).toBe(batch.source.licenseUrl);
    const rebuilt = createHash("sha256");
    let bytesRead = 0;
    let offset: number | null = 0;
    while (offset !== null) {
      const chunk = await fetchAssetChunk(entry, offset);
      expect(chunk.sha256).toBe(row.delivery.sha256);
      expect(chunk.offset).toBe(bytesRead);
      const bytes = Buffer.from(chunk.data, "base64");
      expect(bytes.length).toBe(chunk.bytes);
      expect(bytes.length).toBeGreaterThan(0);
      rebuilt.update(bytes);
      bytesRead += bytes.length;
      expect(chunk.nextOffset).toBe(bytesRead < glb.length ? bytesRead : null);
      offset = chunk.nextOffset;
    }
    expect(bytesRead).toBe(glb.length);
    expect(rebuilt.digest("hex")).toBe(row.delivery.sha256);
  }, 30_000);
}
