import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import data from "../../assets/curadoria-fauna-e-props-brasil-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";
import { fetchAssetChunk } from "./server/asset-fetch";

const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

it("mantém 40 animais e 19 objetos selecionados e os dois ZIPs licenciados", async () => {
  expect(data.items).toHaveLength(59);
  expect(data.items.filter((x) => x.group === "fauna")).toHaveLength(40);
  expect(data.items.filter((x) => x.group === "props")).toHaveLength(19);
  expect(new Set(data.items.map((x) => x.geometrySha256)).size).toBe(59);
  expect(new Set(data.items.map((x) => x.normalizedShapeSha256)).size).toBe(59);
  expect(data.packs).toHaveLength(2);
  for (const p of data.packs) {
    const bytes = await readFile(p.path);
    expect(bytes).toHaveLength(p.bytes);
    expect(p.bytes).toBeLessThan(4_000_000);
    expect(sha(bytes)).toBe(p.sha256);
    expect(bytes.includes(Buffer.from("LICENSE.txt"))).toBe(true);
  }
});

for (const row of data.items) {
  it("serve o GLB original e licenciado de " + row.slug, async () => {
    expect(row.nearestSilhouette.similarity).toBeLessThan(0.8);
    expect(row.triangleCount).toBeGreaterThan(0);
    expect(row.triangleCount).toBeLessThan(20_000);
    const entry = await getAssetEntry(row.slug);
    if (entry?.remote?.provider !== "member") throw Error("GLB sem entrega");
    expect(entry.categories).toEqual(["3d"]);
    expect(entry.sourceUrl).toBe(row.sourceUrl);
    expect(entry.author).toBe("Kayque Rotondo");
    expect(entry.license).toBe("CC0-1.0");
    expect(entry.remote).toEqual(row.delivery);
    const url = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
    for (const preview of [false, true]) {
      const r = await assetDownload(new NextRequest(url + (preview ? "?preview=1" : "")), row.slug);
      expect(r.status).toBe(200);
      expect(r.headers.get("content-type")).toBe("model/gltf-binary");
      const bytes = Buffer.from(await r.arrayBuffer());
      expect(bytes.subarray(0, 4).toString()).toBe("glTF");
      expect(bytes.readUInt32LE(8)).toBe(bytes.length);
      expect(bytes).toHaveLength(row.delivery.bytes);
      expect(sha(bytes)).toBe(row.sourceSha256);
      const h = createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
      expect(h).toBe(row.sourceGitBlob);
    }
    const chunk = await fetchAssetChunk(entry, 0);
    expect(chunk.sha256).toBe(row.sourceSha256);
  });
}
