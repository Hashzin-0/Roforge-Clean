import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-shaders-godot-interface-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const digest = (b: Buffer) => createHash("sha256").update(b).digest("hex");

it("entrega seis fontes canvas_item MIT com origens e escopo explícitos", async () => {
  expect(batch.items).toHaveLength(6);
  expect(batch.items.filter((row) => row.requiresScreenTexture)).toHaveLength(3);
  expect(batch.items.flatMap((row) => row.manualInputs)).toHaveLength(2);
  expect(new Set(batch.items.map((row) => row.sourceSha256)).size).toBe(6);
  for (const row of batch.items) {
    const asset = await getAssetEntry(row.slug);
    expect(asset?.categories).toEqual(["shaders"]);
    expect(asset?.license).toBe("MIT");
    expect(asset?.sourceUrl).toBe(row.sourceUrl);
    expect(asset?.previewKind).toBe("none");
    const file = await readFile("public" + row.file);
    expect(file).toHaveLength(row.bytes);
    expect(digest(file)).toBe(row.sha256);
    for (const name of Object.keys(row.memberSha256)) {
      expect(file.includes(Buffer.from(name))).toBe(true);
      expect(name).not.toMatch(/\.(gd|tscn|exe)$/);
    }
    const res = await assetDownload(
      new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug,
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/zip");
    expect(Buffer.from(await res.arrayBuffer())).toEqual(file);
  }
}, 35_000);
