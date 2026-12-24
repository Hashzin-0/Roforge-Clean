import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-mpi-embm-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("entrega cinco gestos MPI EMBM CC BY com tomadas recortadas", async () => {
  expect(batch.items).toHaveLength(5);
  expect(new Set(batch.items.map(row => row.originalSha256)).size).toBe(5);
  expect(new Set(batch.items.map(row => row.clipSha256)).size).toBe(5);
  for (const row of batch.items) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["animations"]);
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.license).toBe("CC-BY-4.0");
    expect(item?.downloadUrl).toBe(row.file);
    expect(row.frames).toBe(row.frameEndInclusive-row.frameStart+1);
    expect(row.frameEndInclusive).toBeLessThan(row.parentFrames);
    expect(row.joints).toBe(23);
    const res = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/zip");
    const bytes = Buffer.from(await res.arrayBuffer());
    expect(bytes).toHaveLength(row.bytes);
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(row.sha256);
    for (const name of [row.member, "ORIGEM-E-LICENCA.txt"]) {
      expect(bytes.includes(Buffer.from(name))).toBe(true);
    }
  }
}, 30000);
