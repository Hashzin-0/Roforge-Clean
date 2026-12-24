import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-nps-sonoridades-naturais-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";
import { fetchAssetChunk } from "./server/asset-fetch";

const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

it("preserva nove gravações de campo e créditos oficiais de domínio público", async () => {
  expect(batch.items).toHaveLength(9);
  expect(batch.source.license).toBe("Public Domain");
  expect(batch.roblox.studioTested).toBe(false);
  expect(batch.roblox.uploadedToRoblox).toBe(false);
  expect(new Set(batch.items.map(r => r.pcmMono22050Sha256)).size).toBe(9);
  expect(new Set(batch.items.map(r => r.audioUrl)).size).toBe(9);
  for (const pack of batch.packs) {
    const zip = await readFile(pack.path);
    expect(zip).toHaveLength(pack.bytes);
    expect(digest(zip)).toBe(pack.sha256);
    const members = batch.items.filter(r => r.delivery.path === pack.path);
    expect(members).toHaveLength(pack.count);
    const sourceOffset = Math.max(...members.map(r => r.delivery.offset + r.delivery.bytes));
    expect(zip.readUInt32LE(sourceOffset)).toBe(0x04034b50);
    const nameLength = zip.readUInt16LE(sourceOffset + 26);
    const extraLength = zip.readUInt16LE(sourceOffset + 28);
    const compressedLength = zip.readUInt32LE(sourceOffset + 18);
    expect(zip.subarray(sourceOffset + 30, sourceOffset + 30 + nameLength).toString()).toBe("ORIGEM-E-LICENCA.txt");
    const dataOffset = sourceOffset + 30 + nameLength + extraLength;
    const credits = inflateRawSync(zip.subarray(dataOffset, dataOffset + compressedLength)).toString("utf8");
    expect(credits).toContain("domínio público");
    for (const row of members) {
      expect(credits).toContain(row.filename + " — " + row.sourceCredit);
      expect(credits).toContain(row.publicDomainStatementUrl);
      expect(credits).toContain(row.sourceUrl);
      expect(credits).toContain(row.audioUrl);
    }
  }
});

for (const row of batch.items) {
  it("entrega MP3 original com prévia e chunks: " + row.slug, async () => {
    const item = await getAssetEntry(row.slug);
    if (item?.remote?.provider !== "member") throw Error("Áudio original não catalogado");
    expect(item.categories).toEqual(["sfx"]);
    expect(item.sourceUrl).toBe(row.sourceUrl);
    expect(item.license).toBe(batch.source.license);
    expect(item.remote).toEqual(row.delivery);
    expect(row.sampleRate).toBeLessThanOrEqual(48000);
    expect([1, 2]).toContain(row.channels);
    expect(row.durationSeconds).toBeLessThan(420);
    expect(row.delivery.bytes).toBeLessThan(20000000);
    const url = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
    for (const inline of [true, false]) {
      const response = await assetDownload(new NextRequest(url + (inline ? "?preview=1" : "")), row.slug);
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toBe("audio/mpeg");
      expect(response.headers.get("content-disposition")).toMatch(inline ? /^inline/ : /^attachment/);
      const b = Buffer.from(await response.arrayBuffer());
      expect(b).toHaveLength(row.delivery.bytes);
      expect(b.toString("ascii", 0, 3) === "ID3" || (b[0] === 255 && (b[1] & 224) === 224)).toBe(true);
      expect(digest(b)).toBe(row.originalSha256);
    }
    let offset: number | null = 0;
    let loaded = 0;
    const hash = createHash("sha256");
    while (offset !== null) {
      const chunk: Awaited<ReturnType<typeof fetchAssetChunk>> = await fetchAssetChunk(item, offset);
      expect(chunk.sha256).toBe(row.originalSha256);
      expect(chunk.bytes).toBeGreaterThan(0);
      expect(chunk.offset).toBe(loaded);
      const body = Buffer.from(chunk.data, "base64");
      expect(body).toHaveLength(chunk.bytes);
      hash.update(body);
      loaded += body.length;
      expect(chunk.nextOffset).toBe(loaded < row.delivery.bytes ? loaded : null);
      offset = chunk.nextOffset;
    }
    expect(loaded).toBe(row.delivery.bytes);
    expect(hash.digest("hex")).toBe(row.originalSha256);
  }, 30000);
}
