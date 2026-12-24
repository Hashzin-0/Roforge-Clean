import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import assets from "../../assets/curadoria-garsipal-redeclipse-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

it("distribui os OGG de garsipal como download e prévia", async () => {
  const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
  expect(assets).toHaveLength(10);
  expect(new Set(assets.map(row => row.mono22050PcmSha256)).size).toBe(assets.length);
  for (const row of assets) {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["sfx"]);
    expect(item?.author).toBe("garsipal");
    expect(item?.license).toBe("CC0-1.0");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.previewKind).toBe("audio");
    expect(item?.previewUrl).toBe(row.file);
    expect(item?.downloadUrl).toBe(row.file);
    const bytes = await readFile("public" + row.file);
    expect(bytes).toHaveLength(row.bytes);
    expect(bytes.subarray(0, 4).toString()).toBe("OggS");
    expect(sha(bytes)).toBe(row.sha256);
    const r = await assetDownload(
      new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"),
      row.slug,
    );
    expect(r.status).toBe(200);
    expect(r.headers.get("content-type")).toBe("audio/ogg");
    expect(sha(Buffer.from(await r.arrayBuffer()))).toBe(row.sha256);
  }
}, 30000);
