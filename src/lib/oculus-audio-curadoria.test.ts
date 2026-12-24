import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-oculus-audio-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("serve 32 recursos de áudio com créditos e licença CC BY 4.0", async () => {
  const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
  expect(batch).toHaveLength(32);
  const clips = batch.flatMap(row => row.parts);
  expect(clips).toHaveLength(37);
  expect(clips.filter(clip => clip.loop)).toHaveLength(3);
  expect(new Set(clips.map(clip => clip.pcmSha256)).size).toBe(37);
  for (const row of batch) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["sfx"]);
    expect(item?.license).toBe("CC-BY-4.0");
    expect(item?.author).toBe("Oculus VR, LLC");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.downloadUrl).toBe(row.file);
    const bytes = await readFile("public" + row.file);
    expect(bytes).toHaveLength(row.bytes);
    expect(sha(bytes)).toBe(row.sha256);
    expect(bytes.subarray(0, 2).toString()).toBe("PK");
    for (const entry of ["ATTRIBUTION.md", "LICENSE.txt", ...row.parts.map(part => part.sourcePath.slice(4))]) {
      expect(bytes.includes(Buffer.from(entry))).toBe(true);
    }
    const result = await assetDownload(
      new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug,
    );
    expect(result.status).toBe(200);
    expect(result.headers.get("content-type")).toBe("application/zip");
    expect(sha(Buffer.from(await result.arrayBuffer()))).toBe(row.sha256);
  }
}, 30000);
