import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-fontes-jogos-ofl-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const digest = (b: Buffer) => createHash("sha256").update(b).digest("hex");

it("conta famílias tipográficas, não os estilos", () => {
  expect(batch.items).toHaveLength(6);
  expect(batch.items.flatMap((row) => row.fonts)).toHaveLength(8);
  expect(batch.items.find((row) => row.slug.endsWith("dotgothic16"))?.fonts[0]?.cjk).toBeGreaterThan(6000);
});

for (const row of batch.items) {
  it("serve originais e a licença OFL: " + row.title, async () => {
    const entry = await getAssetEntry(row.slug);
    expect(entry?.categories).toEqual(["ui"]);
    expect(entry?.license).toBe("OFL-1.1");
    expect(entry?.sourceUrl).toBe(row.sourceUrl);
    expect(entry?.downloadUrl).toBe(row.downloadUrl);
    expect(digest(await readFile("public" + row.previewUrl))).toBe(row.previewSha256);
    const url = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
    const response = await assetDownload(new NextRequest(url), row.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    const bytes = Buffer.from(await response.arrayBuffer());
    expect(bytes).toHaveLength(row.bytes);
    expect(digest(bytes)).toBe(row.sha256);
    const files = new Map<string, Buffer>();
    let index = 0;
    while (index + 30 < bytes.length && bytes.readUInt32LE(index) === 0x04034b50) {
      const compressedSize = bytes.readUInt32LE(index + 18);
      const uncompressedSize = bytes.readUInt32LE(index + 22);
      const nameBegin = index + 30;
      const nameEnd = nameBegin + bytes.readUInt16LE(index + 26);
      const bodyBegin = nameEnd + bytes.readUInt16LE(index + 28);
      const name = bytes.toString("utf8", nameBegin, nameEnd);
      expect(files.has(name)).toBe(false);
      expect(bytes.readUInt16LE(index + 8)).toBe(8);
      expect(bodyBegin + compressedSize).toBeLessThanOrEqual(bytes.length);
      const data = inflateRawSync(bytes.subarray(bodyBegin, bodyBegin + compressedSize), { maxOutputLength: 3_000_000 });
      expect(data).toHaveLength(uncompressedSize);
      files.set(name, data);
      index = bodyBegin + compressedSize;
    }
    expect(bytes.readUInt32LE(index)).toBe(0x02014b50);
    expect([...files.keys()].sort()).toEqual([...row.fonts.map((f) => f.name), "OFL.txt", "ORIGEM.txt"].sort());
    for (const font of row.fonts) {
      const data = files.get(font.name);
      if (!data) throw Error("TTF ausente do pacote");
      expect(data.readUInt32BE(0)).toBe(0x00010000);
      expect(digest(data)).toBe(font.sha256);
      expect(font.sampleCoverage).toBe(true);
    }
    const license = files.get("OFL.txt");
    if (!license) throw Error("Licença ausente do pacote");
    expect(license.toString("utf8")).toContain("SIL Open Font License, Version 1.1");
    expect(digest(license)).toBe(row.licenseSha256);
  });
}
