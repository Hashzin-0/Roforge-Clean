import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-before-nightfall-mapas-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("entrega três blockouts Before Nightfall com ZIP local", async () => {
  const sha = (value: Buffer) => createHash("sha256").update(value).digest("hex");
  expect(batch).toHaveLength(3);
  expect(new Set(batch.map(row => row.topologySha256)).size).toBe(3);
  for (const row of batch) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["maps","roblox"]);
    expect(item?.license).toBe("MIT");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.previewUrl).toBe(row.preview);
    expect(item?.downloadUrl).toBe(row.file);
    const zip = await readFile("public" + row.file);
    const preview = await readFile("public" + row.preview);
    expect(zip).toHaveLength(row.bytes);
    expect(sha(zip)).toBe(row.sha256);
    expect(sha(preview)).toBe(row.previewSha256);
    expect(preview.subarray(1, 4).toString()).toBe("PNG");
    expect(Object.keys(row.memberSha256)).toContain("Mapa.rbxmx");
    for (const name of Object.keys(row.memberSha256)) {
      expect(zip.includes(Buffer.from(name))).toBe(true);
    }
    const res = await assetDownload(
      new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug,
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/zip");
    expect(sha(Buffer.from(await res.arrayBuffer()))).toBe(row.sha256);
  }
}, 60_000);
