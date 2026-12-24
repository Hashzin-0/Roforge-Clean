import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-effekseer-projetos-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("entrega quatro projetos CC0 Effekseer com recursos originais", async () => {
  const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
  expect(batch).toHaveLength(4);
  expect(new Set(batch.map(row => row.effectSha256)).size).toBe(4);
  for (const row of batch) {
    expect(row.parts.find(part => part.relativePath === row.project)?.sha256)
      .toBe(row.effectSha256);
    expect(row.parts.every(part => !part.relativePath.split("/").includes(".."))).toBe(true);
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["vfx"]);
    expect(item?.license).toBe("CC0-1.0");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.previewKind).toBe("none");
    expect(item?.downloadUrl).toBe(row.file);
    const bytes = await readFile("public" + row.file);
    expect(bytes).toHaveLength(row.bytes);
    expect(sha(bytes)).toBe(row.sha256);
    expect(bytes.subarray(0, 2).toString()).toBe("PK");
    expect(bytes.includes(Buffer.from("LICENCA-ORIGINAL.md"))).toBe(true);
    expect(row.parts.every(part => bytes.includes(Buffer.from(part.relativePath)))).toBe(true);
    const result = await assetDownload(
      new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug,
    );
    expect(result.status).toBe(200);
    expect(result.headers.get("content-type")).toBe("application/zip");
    expect(sha(Buffer.from(await result.arrayBuffer()))).toBe(row.sha256);
  }
}, 30000);
