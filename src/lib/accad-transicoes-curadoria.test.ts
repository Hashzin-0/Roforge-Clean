import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-accad-transicoes-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("entrega oito famílias ACCAD CC BY com dez tomadas", async () => {
  expect(batch).toHaveLength(8);
  expect(new Set(batch.flatMap(row => row.parts.map(part => part.sourceMotionSha256))).size).toBe(10);
  expect(batch.flatMap(row => row.parts).filter(part => part.frames !== part.sourceFrames)).toMatchObject([
    { filename: "flip.bvh", frames: 356, sourceFrames: 7200, joints: 22 },
  ]);
  for (const row of batch) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["animations"]);
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.license).toBe("CC BY 3.0");
    expect(item?.downloadUrl).toBe(row.file);
    const res = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/zip");
    const bytes = Buffer.from(await res.arrayBuffer());
    expect(bytes).toHaveLength(row.sizeBytes);
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(row.sha256);
    for (const name of [...row.parts.map(part => part.filename), "CREDITOS-E-LICENCA.txt"]) {
      expect(bytes.includes(Buffer.from(name))).toBe(true);
    }
  }
}, 30000);
