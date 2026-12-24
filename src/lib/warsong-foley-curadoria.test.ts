import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-warsong-rpg-foley-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("disponibiliza oito famílias distintas de foley Warsong CC0", async () => {
  const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
  expect(batch).toHaveLength(8);
  const clips = batch.flatMap(row => row.clips);
  expect(clips).toHaveLength(27);
  expect(new Set(clips.map(clip => clip.pcmSha256)).size).toBe(27);
  for (const row of batch) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["sfx"]);
    expect(item?.license).toBe("CC0-1.0");
    expect(item?.author).toBe("Wareya");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.downloadUrl).toBe(row.file);
    expect(item?.previewUrl).toBe(row.preview);
    const zip = await readFile("public" + row.file);
    const wav = await readFile("public" + row.preview);
    expect(sha(zip)).toBe(row.sha256);
    expect(zip.length).toBe(row.bytes);
    expect(zip.subarray(0, 2).toString()).toBe("PK");
    expect(wav.subarray(0, 4).toString()).toBe("RIFF");
    expect(sha(wav)).toBe(row.clips[0].sha256);
    for (const name of ["ATTRIBUTION.md", "LICENSE.txt", ...row.clips.map(clip => clip.file)]) {
      expect(zip.includes(Buffer.from(name))).toBe(true);
    }
    const result = await assetDownload(
      new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug,
    );
    expect(result.status).toBe(200);
    expect(result.headers.get("content-type")).toBe("application/zip");
    expect(sha(Buffer.from(await result.arrayBuffer()))).toBe(row.sha256);
  }
}, 30000);
