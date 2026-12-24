import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-icones-meteorologia-oficinas-acessiveis-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const digest = (data: Buffer, algorithm = "sha256") => createHash(algorithm).update(data).digest("hex");

function unzip(data: Buffer) {
  const entries = new Map<string, Buffer>();
  let offset = 0;
  while (offset + 30 <= data.length && data.readUInt32LE(offset) === 0x04034b50) {
    const compressed = data.readUInt32LE(offset + 18);
    const raw = data.readUInt32LE(offset + 22);
    const fn = data.readUInt16LE(offset + 26);
    const start = offset + 30 + fn + data.readUInt16LE(offset + 28);
    const name = data.toString("ascii", offset + 30, offset + 30 + fn);
    expect(data.readUInt16LE(offset + 6) & 9).toBe(0);
    expect(data.readUInt16LE(offset + 8)).toBe(8);
    expect(start + compressed).toBeLessThanOrEqual(data.length);
    expect(name).toMatch(/^(?:original\.svg|icone-roblox\.png|CREDITOS\.txt|LICENSE\.txt|LEIA-ME\.txt)$/);
    expect(entries.has(name)).toBe(false);
    const contents = inflateRawSync(data.subarray(start, start + compressed), { maxOutputLength: 100_000 });
    expect(contents).toHaveLength(raw);
    entries.set(name, contents);
    offset = start + compressed;
  }
  expect(data.readUInt32LE(offset)).toBe(0x02014b50);
  return entries;
}

it("conta 12 símbolos inéditos sem variantes de intensidade, estilo ou cor", () => {
  expect(batch).toHaveLength(12);
  expect(new Set(batch.map(r => r.maskSha256)).size).toBe(12);
  expect(new Set(batch.map(r => r.sourceSha256)).size).toBe(12);
  expect(batch.filter(r => r.family === "meteorologia").map(r => r.license)).toEqual(Array(4).fill("CC-BY-4.0"));
  expect(batch.filter(r => r.family === "mulberry").map(r => r.license)).toEqual(Array(8).fill("CC-BY-SA-4.0"));
});

for (const row of batch) {
  it("baixa SVG original, PNG RGBA, créditos e licença: " + row.slug, async () => {
    const entry = await getAssetEntry(row.slug);
    expect(entry).toMatchObject({ categories: ["icons"], origin: "external", author: row.author, license: row.license, format: "ZIP", sizeBytes: row.bytes, sourceUrl: row.sourceUrl, previewUrl: row.preview, downloadUrl: row.file });
    const response = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    const bytes = Buffer.from(await response.arrayBuffer());
    expect(bytes).toHaveLength(row.bytes);
    expect(digest(bytes)).toBe(row.sha256);
    expect(digest(await readFile("public" + row.preview))).toBe(row.previewSha256);
    const zip = unzip(bytes);
    expect([...zip.keys()].sort()).toEqual(Object.keys(row.membersSha256).sort());
    for (const [name, hash] of Object.entries(row.membersSha256)) {
      const file = zip.get(name);
      if (!file) throw new Error("Arquivo ausente: " + name);
      expect(digest(file)).toBe(hash);
    }
    const svg = zip.get("original.svg")!;
    expect(digest(svg)).toBe(row.sourceSha256);
    expect(digest(Buffer.concat([Buffer.from("blob " + svg.length + "\0"), svg]), "sha1")).toBe(row.sourceGitBlob);
    expect(svg.toString()).not.toMatch(/<!\s*(?:DOCTYPE|ENTITY)|<script|javascript:|<foreignObject|\bhref=/i);
    const png = zip.get("icone-roblox.png")!;
    expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect([png.readUInt32BE(16), png.readUInt32BE(20), png[24], png[25]]).toEqual([256, 256, 8, 6]);
    expect(zip.get("CREDITOS.txt")?.toString()).toContain(row.sourceUrl);
    expect(zip.get("CREDITOS.txt")?.toString()).toContain(row.author);
    expect(zip.get("CREDITOS.txt")?.toString()).toContain(row.licenseEvidence);
    expect(zip.get("LICENSE.txt")?.toString()).toContain(row.licenseUrl.replace(/\/$/, ""));
    expect(zip.get("LEIA-ME.txt")?.toString()).toContain("Roblox Studio");
  });
}
