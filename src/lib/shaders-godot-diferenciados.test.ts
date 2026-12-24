import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-shaders-godot-diferenciados-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("entrega nove shaders Godot originais e atribuídos", async () => {
  const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");
  expect(batch).toHaveLength(9);
  expect(new Set(batch.map(row => row.sourceSha256)).size).toBe(9);
  for (const row of batch) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["shaders"]);
    expect(item?.license).toBe("MIT");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.downloadUrl).toBe(row.file);
    const bytes = await readFile("public" + row.file);
    expect(bytes).toHaveLength(row.bytes);
    expect(sha(bytes)).toBe(row.sha256);
    for (const name of ["shader.gdshader", "README.md", "LICENSE.txt"]) {
      expect(bytes.includes(Buffer.from(name))).toBe(true);
    }
    const response = await assetDownload(
      new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug,
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    expect(sha(Buffer.from(await response.arrayBuffer()))).toBe(row.sha256);
  }
}, 30_000);
