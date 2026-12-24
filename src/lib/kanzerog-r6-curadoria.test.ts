import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-kanzerog-r6-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("entrega duas sequências nativas R6 com origem e licença MIT", async () => {
  const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
  expect(batch.map(row => [row.loop, row.seconds, row.keyframes, row.markers.length]))
    .toEqual([[true, 0.8, 3, 0], [false, 4.7, 9, 6]]);
  expect(new Set(batch.map(row => row.motionSha256)).size).toBe(2);
  expect(batch[1].markers.map(({ name, time }) => [name, time]))
    .toEqual([["Charge", 0.35], ["Cast", 0.95], ["WhipRight", 1.65], ["WhipLeft", 2.45], ["Slam", 3.35], ["Release", 4.05]]);
  for (const row of batch) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["r6", "animations"]);
    expect(item?.license).toBe("MIT");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.downloadUrl).toBe(row.file);
    expect(item?.previewKind).toBe("none");
    const bytes = await readFile("public" + row.file);
    expect(sha(bytes)).toBe(row.sha256);
    expect(bytes).toHaveLength(row.bytes);
    expect(bytes.subarray(0, 2).toString()).toBe("PK");
    for (const entry of [row.slug + ".rbxmx", "SOURCE.json", "LICENSE.txt", "ORIGEM.txt"]) {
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
