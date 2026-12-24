import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-abstraction-trilhas-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("entrega onze trilhas CC0 independentes de Abstraction", async () => {
  const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");
  expect(batch.tracks).toHaveLength(11);
  expect(new Set(batch.tracks.map(row => row.pcmSha256)).size).toBe(11);
  expect(batch.maxPartialChromaprintAgreement).toBeLessThan(0.85);
  for (const row of batch.tracks) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["music"]);
    expect(item?.license).toBe("CC0-1.0");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.previewUrl).toBe(row.file);
    expect(item?.downloadUrl).toBe(row.file);
    const b = await readFile("public" + row.file);
    expect(b.subarray(0, 4).toString()).toBe("OggS");
    expect(b.includes(Buffer.from("CC0 1.0 Universal"))).toBe(true);
    expect(b).toHaveLength(row.bytes);
    expect(sha(b)).toBe(row.sha256);
    const result = await assetDownload(
      new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug,
    );
    expect(result.status).toBe(200);
    expect(result.headers.get("content-type")).toBe("audio/ogg");
    expect(sha(Buffer.from(await result.arrayBuffer()))).toBe(row.sha256);
  }
}, 40_000);
