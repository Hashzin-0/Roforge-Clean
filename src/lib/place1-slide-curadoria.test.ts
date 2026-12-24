import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-place1-slide-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("entrega ciclos Place1 nativos R6 e R15 sem scripts", async () => {
  const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
  expect(batch.map(row => [row.category, row.keyframes, row.posesPerKeyframe, row.authoredHipHeight, row.seconds, row.loop]))
    .toEqual([["r6", 5, 7, 0, 0.64, true], ["r15", 5, 16, 2, 0.64, true]]);
  expect(new Set(batch.map(row => row.motionSha256)).size).toBe(2);
  for (const row of batch) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual([row.category, "animations"]);
    expect(item?.license).toBe("MIT");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.downloadUrl).toBe(row.file);
    const bytes = await readFile("public" + row.file);
    expect(bytes).toHaveLength(row.bytes);
    expect(sha(bytes)).toBe(row.sha256);
    for (const name of [row.slug + ".rbxmx", "LICENSE.txt", "THIRD_PARTY_NOTICES.md", "ORIGEM.txt"]) {
      expect(bytes.includes(Buffer.from(name))).toBe(true);
    }
    const result = await assetDownload(
      new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug,
    );
    expect(result.status).toBe(200);
    expect(result.headers.get("content-type")).toBe("application/zip");
    expect(sha(Buffer.from(await result.arrayBuffer()))).toBe(row.sha256);
  }
}, 30000);
