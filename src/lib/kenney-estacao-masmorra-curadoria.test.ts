import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-kenney-estacao-masmorra-20261221.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";
import { fetchAssetChunk } from "./server/asset-fetch";
import { readAssetMember } from "./server/asset-member";

const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

it("entrega modelos originais CC0 e suas texturas de dois kits Kenney", async () => {
  expect(batch.items).toHaveLength(18);
  expect(batch.sources).toHaveLength(2);
  expect(batch.items.filter((row) => row.sourceActionNames.length > 0)).toHaveLength(2);
  expect(new Set(batch.items.map((row) => row.geometrySha256)).size).toBe(18);
  for (const source of batch.sources) {
    const container = await readFile(source.path);
    expect(container).toHaveLength(source.bytes);
    expect(digest(container)).toBe(source.sha256);
  }
  for (const row of batch.items) {
    const item = await getAssetEntry(row.slug);
    if (!item || item.remote?.provider !== "member") throw Error("Modelo indisponível");
    expect(item.categories).toEqual(row.category === "animations" ? ["animations", "3d"] : ["3d"]);
    expect(item.sourceUrl).toBe(row.sourceUrl);
    expect(item.license).toBe(batch.license);
    expect(item.remote).toEqual(row.delivery);
    const model = await readAssetMember(item.remote);
    expect(digest(model)).toBe(row.delivery.sha256);
    const url = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
    const preview = await assetDownload(new NextRequest(url + "?preview=1"), row.slug);
    expect(preview.status).toBe(200);
    expect(preview.headers.get("content-type")).toBe("model/gltf-binary");
    const glb = Buffer.from(await preview.arrayBuffer());
    expect(glb.readUInt32LE(8)).toBe(glb.length);
    const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString()) as { images: Array<{uri: string}> };
    expect(json.images).toHaveLength(row.delivery.textures.length);
    for (const [index, img] of json.images.entries()) {
      const original = JSON.parse(model.subarray(20, 20 + model.readUInt32LE(12)).toString()) as typeof json;
      const texture = row.delivery.textures.find((t) => t.name === original.images[index].uri);
      if (!texture) throw Error("Textura indisponível");
      expect(img.uri).toMatch(/^data:image\/png;base64,/);
      expect(digest(Buffer.from(img.uri.split(",")[1], "base64"))).toBe(texture.sha256);
    }
    const download = await assetDownload(new NextRequest(url), row.slug);
    expect(download.status).toBe(200);
    expect(download.headers.get("content-type")).toBe("application/zip");
    const zip = Buffer.from(await download.arrayBuffer());
    // The ZIP writer uses stored members, so checked original bytes are recoverable intact.
    expect(zip.includes(model)).toBe(true);
    for (const texture of row.delivery.textures) {
      if (texture.method !== 0 && texture.method !== 8) throw Error("Método ZIP inválido");
      expect(zip.includes(await readAssetMember({ ...texture, provider: "member", method: texture.method }))).toBe(true);
    }
    const chunk = await fetchAssetChunk(item, 0);
    expect(Buffer.from(chunk.data, "base64")).toEqual(zip.subarray(0, chunk.bytes));
    expect(chunk.sha256).toBe(digest(zip));
  }
}, 35_000);

