import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-game-icons-net-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("distribui ícones distintos e creditados com prévia local", async () => {
  const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
  expect(batch).toHaveLength(53);
  expect(new Set(batch.map(row => row.theme)).size).toBe(7);
  expect(new Set(batch.map(row => row.silhouetteSha256)).size).toBe(batch.length);
  expect(new Set(batch.map(row => row.previewSha256)).size).toBe(batch.length);
  for (const row of batch) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["icons"]);
    expect(item?.author).toBe(row.author);
    expect(item?.license).toBe("CC-BY-3.0");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.downloadUrl).toBe(row.file);
    expect(item?.previewUrl).toBe(row.preview);
    const png = await readFile("public" + row.preview);
    expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(sha(png)).toBe(row.previewSha256);
    const bytes = await readFile("public" + row.file);
    expect(bytes).toHaveLength(row.bytes);
    expect(sha(bytes)).toBe(row.sha256);
    expect(bytes.includes(Buffer.from("CREDITOS.txt"))).toBe(true);
    expect(bytes.includes(Buffer.from("LICENSE.txt"))).toBe(true);
    const res = await assetDownload(
      new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug,
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/zip");
    expect(sha(Buffer.from(await res.arrayBuffer()))).toBe(row.sha256);
  }
}, 30000);
