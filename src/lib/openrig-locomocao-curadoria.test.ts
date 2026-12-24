import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-openrig-locomocao-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("entrega três animações OpenRig R15 sem scripts ou mídia externa", async () => {
  const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
  expect(batch.map(row => [row.seconds, row.keyframes, row.markers, row.loop]))
    .toEqual([[3, 27, 0, true], [1.85, 27, 3, false], [1, 11, 2, true]]);
  expect(new Set(batch.map(row => row.motionSha256)).size).toBe(3);
  for (const row of batch) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["r15", "animations"]);
    expect(item?.author).toBe("OpenRig Studio contributors");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.license).toBe("MIT");
    expect(item?.downloadUrl).toBe(row.file);
    const bytes = await readFile("public" + row.file);
    expect(sha(bytes)).toBe(row.sha256);
    expect(bytes).toHaveLength(row.bytes);
    for (const name of [row.slug + ".rbxmx", "LICENSE.txt", "ORIGEM.md"]) {
      expect(bytes.includes(Buffer.from(name))).toBe(true);
    }
    const response = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    expect(sha(Buffer.from(await response.arrayBuffer()))).toBe(row.sha256);
  }
}, 30000);
