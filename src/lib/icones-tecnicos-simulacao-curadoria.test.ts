import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-icones-tecnicos-simulacao-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha = (data: Buffer) => createHash("sha256").update(data).digest("hex");
const namePattern = /^(?:icone\.svg|icone-roblox\.png|CREDITOS\.txt|LICENSE\.txt|LEIA-ME\.txt)$/;

function unzip(data: Buffer) {
  let p = 0;
  const m = new Map<string, Buffer>();
  while (p + 30 <= data.length && data.readUInt32LE(p) === 0x04034b50) {
    expect(data.readUInt16LE(p + 6) & 9).toBe(0);
    expect(data.readUInt16LE(p + 8)).toBe(8);
    const c = data.readUInt32LE(p + 18);
    const n = data.readUInt32LE(p + 22);
    const names = data.readUInt16LE(p + 26);
    const start = p + 30 + names + data.readUInt16LE(p + 28);
    expect(start + c).toBeLessThanOrEqual(data.length);
    const name = data.toString("ascii", p + 30, p + 30 + names);
    expect(name).toMatch(namePattern);
    expect(m.has(name)).toBe(false);
    const out = inflateRawSync(data.subarray(start, start + c), { maxOutputLength: 64_000 });
    expect(out).toHaveLength(n);
    m.set(name, out);
    p = start + c;
  }
  expect(data.readUInt32LE(p)).toBe(0x02014b50);
  return m;
}

it("conta 20 símbolos de três famílias sem contar SVG, PNG ou preview como variações", () => {
  expect(batch).toHaveLength(20);
  expect(new Set(batch.map((row) => row.maskSha256)).size).toBe(20);
  expect(new Set(batch.map((row) => row.sourceGitBlob)).size).toBe(20);
  const families = batch.map((row) => row.family);
  expect(families.filter((f) => f === "nps")).toHaveLength(8);
  expect(families.filter((f) => f === "infra")).toHaveLength(4);
  expect(families.filter((f) => f === "elect")).toHaveLength(8);
});

for (const row of batch) {
  it("serve PNG 128px, SVG sanitizado e licença por símbolo: " + row.slug, async () => {
    const entry = await getAssetEntry(row.slug);
    expect(entry?.categories).toEqual(["icons"]);
    expect(entry?.license).toBe(row.license);
    expect(entry?.sourceUrl).toBe(row.sourceUrl);
    expect(entry?.downloadUrl).toBe(row.file);
    expect(entry?.previewUrl).toBe(row.preview);

    const preview = await readFile("public" + row.preview);
    expect(preview.toString("ascii", 8, 12)).toBe("WEBP");
    expect(sha(preview)).toBe(row.previewSha256);

    const route = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
    const response = await assetDownload(new NextRequest(route), row.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    const data = Buffer.from(await response.arrayBuffer());
    expect(data).toHaveLength(row.bytes);
    expect(sha(data)).toBe(row.sha256);
    const files = unzip(data);
    expect([...files.keys()].sort()).toEqual(Object.keys(row.membersSha256).sort());
    for (const [filename, digest] of Object.entries(row.membersSha256)) {
      const member = files.get(filename);
      if (!member) throw new Error("Arquivo ausente: " + filename);
      expect(sha(member)).toBe(digest);
    }
    const svg = files.get("icone.svg")?.toString("utf8") ?? "";
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(svg).toMatch(/<(?:path|polygon|circle|rect|line|ellipse|polyline|text)\b/);
    expect(svg.replace('xmlns="http://www.w3.org/2000/svg"', "")).not.toMatch(/https?:|<script|\bon\w+=|<foreignObject|\bhref\s*=|url\s*\(|<!DOCTYPE|<!ENTITY|@import|rbxasset|<metadata/i);
    const png = files.get("icone-roblox.png");
    if (!png) throw Error("PNG ausente");
    expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(png.toString("ascii", 12, 16)).toBe("IHDR");
    expect(png.readUInt32BE(16)).toBe(128);
    expect(png.readUInt32BE(20)).toBe(128);
    expect(png[25]).toBe(6);

    const license = files.get("LICENSE.txt")?.toString("utf8") ?? "";
    if (row.family === "nps") expect(license).toContain("Mapbox, LLC.");
    if (row.family === "infra") expect(license).toContain("Matthias Vinbruck");
    if (row.family === "elect") expect(license).toContain("CC0 1.0 Universal");
    const credits = files.get("CREDITOS.txt")?.toString("utf8") ?? "";
    expect(credits).toContain(row.author);
    expect(credits).toContain(row.licenseUrl);
    expect(credits).toContain(row.sourceUrl);
  });
}
