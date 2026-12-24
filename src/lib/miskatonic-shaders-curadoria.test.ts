import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-miskatonic-shaders-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("entrega seis famílias MIT sem contar passes à parte", async () => {
  expect(batch).toHaveLength(6);
  expect(batch.flatMap(row => row.sources)).toHaveLength(7);
  for (const row of batch) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["shaders"]);
    expect(item?.license).toBe("MIT");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.downloadUrl).toBe(row.file);
    const r = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(r.status).toBe(200);
    expect(r.headers.get("content-type")).toBe("application/zip");
    const b = Buffer.from(await r.arrayBuffer());
    expect(b).toHaveLength(row.sizeBytes);
    expect(createHash("sha256").update(b).digest("hex")).toBe(row.zipSha256);
    for (const name of [...row.sources.map(part => part.file), "LICENSE.txt", "ORIGEM-E-USO.md"]) {
      expect(b.includes(Buffer.from(name))).toBe(true);
    }
  }
}, 30000);
