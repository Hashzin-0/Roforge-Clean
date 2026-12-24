import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-quaternius-fish-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("entrega 26 GLBs aquáticos CC0 com geometria e rig verificados", async () => {
  const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
  expect(batch).toHaveLength(26);
  expect(new Set(batch.map(row => row.shapeSha256)).size).toBe(26);
  expect(batch.filter(row => row.clips.length === 6 && row.skins > 0)).toHaveLength(20);
  expect(batch.filter(row => row.clips.length === 0 && row.skins === 0)).toHaveLength(6);
  for (const row of batch) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["3d"]);
    expect(item?.license).toBe("CC0-1.0");
    expect(item?.author).toBe("Quaternius");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.previewUrl).toBe(row.file);
    expect(item?.downloadUrl).toBe(row.file);
    const b = await readFile("public" + row.file);
    expect(b).toHaveLength(row.bytes);
    expect(sha(b)).toBe(row.sha256);
    expect(b.subarray(0, 4).toString()).toBe("glTF");
    expect(b.readUInt32LE(4)).toBe(2);
    const g = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
    expect(g.buffers[0].uri).toBeUndefined();
    expect(g.extensionsRequired ?? []).toEqual([]);
    expect(g.skins ?? []).toHaveLength(row.skins);
    expect((g.animations ?? []).map((clip: { name: string }) => clip.name)).toEqual(row.clips);
    const response = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("model/gltf-binary");
    expect(sha(Buffer.from(await response.arrayBuffer()))).toBe(row.sha256);
  }
}, 30000);
