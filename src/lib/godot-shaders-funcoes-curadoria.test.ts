import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-godot-shaders-funcoes-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("entrega cinco famílias MIT sem contar includes e passes à parte", async () => {
  expect(batch).toHaveLength(5);
  expect(batch.flatMap(row => row.parts)).toHaveLength(17);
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
    expect(b).toHaveLength(row.bytes);
    expect(createHash("sha256").update(b).digest("hex")).toBe(row.sha256);
    for (const name of [...row.parts.map(part => part.filename), "LICENSE.txt", "LEIA-ME.txt"]) {
      expect(b.includes(Buffer.from(name))).toBe(true);
    }
  }
}, 30000);
