import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-oga-elenco-animais-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

it("conta famílias CC0 e não quadros", () => {
  expect(batch.items).toHaveLength(18);
  expect(batch.items.reduce((total, item) => total + item.frames, 0)).toBe(70);
  expect(new Set(batch.items.map((row) => row.firstAlphaSilhouetteSha256)).size).toBe(18);
  expect(new Set(batch.items.map((row) => row.author)).size).toBe(3);
});

for (const row of batch.items) {
  it("entrega o PNG de " + row.slug + " com autoria e dimensões", async () => {
    const item = await getAssetEntry(row.slug);
    expect(item?.categories).toEqual(["2d"]);
    expect(item?.license).toBe(row.license);
    expect(item?.author).toBe(row.author);
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.downloadUrl).toBe(row.downloadUrl);
    const response = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/png");
    const data = Buffer.from(await response.arrayBuffer());
    expect(data).toHaveLength(row.bytes);
    expect(data.toString("hex", 0, 8)).toBe("89504e470d0a1a0a");
    expect(data.readUInt32BE(16)).toBe(row.frameWidth * row.frames);
    expect(data.readUInt32BE(20)).toBe(row.frameHeight);
    expect(digest(data)).toBe(row.sha256);
    if (row.frameDurationMs.length) expect(row.frameDurationMs).toHaveLength(row.frames);
    if (row.transform === "PNG original sem alteração") expect(row.sha256).toBe(row.originalSha256);
  });
}
