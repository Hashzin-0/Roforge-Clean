import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-minetest-vfx-atlas-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
const allowed = ["atlas.png", "original.png", "manifesto.json", "CREDITOS.txt", "LEIA-ME.txt", "LICENSE.txt"];
function members(data: Buffer) {
  const result = new Map<string, Buffer>();
  let off = 0;
  while (off + 30 <= data.length && data.readUInt32LE(off) === 0x04034b50) {
    expect(data.readUInt16LE(off + 6) & 9).toBe(0);
    expect(data.readUInt16LE(off + 8)).toBe(8);
    const len = data.readUInt32LE(off + 18), raw = data.readUInt32LE(off + 22);
    const nn = data.readUInt16LE(off + 26), start = off + 30 + nn + data.readUInt16LE(off + 28);
    const name = data.toString("ascii", off + 30, off + 30 + nn);
    expect(allowed).toContain(name);
    expect(result.has(name)).toBe(false);
    expect(start + len).toBeLessThanOrEqual(data.length);
    const member = inflateRawSync(data.subarray(start, start + len), { maxOutputLength: 64_000 });
    expect(member.length).toBe(raw);
    result.set(name, member);
    off = start + len;
  }
  expect(data.readUInt32LE(off)).toBe(0x02014b50);
  expect([...result.keys()].sort()).toEqual([...allowed].sort());
  return result;
}

it("agrupa 38 quadros em três efeitos, não em variantes", () => {
  expect(batch.map(b => b.clip.frameCount)).toEqual([16, 16, 6]);
  expect(batch.map(b => b.clip.durationSeconds)).toEqual([2, 3.3, 1.5]);
  expect(batch[2].author).toBe("Shara RedCat e Vanessa Ezekowitz");
  expect(new Set(batch.map(b => b.source.sha256)).size).toBe(3);
});

for (const row of batch) {
  it("serve um atlas e conserva o PNG, a licença e os créditos: " + row.slug, async () => {
    const entry = await getAssetEntry(row.slug);
    expect(entry).toMatchObject({ categories: ["vfx"], downloadUrl: row.file, previewUrl: row.preview, license: "CC-BY-SA-3.0", sourceUrl: row.source.fileUrl, author: row.author });
    const preview = await readFile("public" + row.preview);
    expect(preview.toString("ascii", 8, 12)).toBe("WEBP");
    expect(sha(preview)).toBe(row.previewSha256);
    const resp = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(resp.status).toBe(200);
    expect(resp.headers.get("content-type")).toBe("application/zip");
    const data = Buffer.from(await resp.arrayBuffer());
    expect(data.length).toBe(row.bytes);
    expect(sha(data)).toBe(row.sha256);
    const files = members(data);
    for (const [name, hash] of Object.entries(row.membersSha256)) expect(sha(files.get(name)!)).toBe(hash);
    const src = files.get("original.png")!, atlas = files.get("atlas.png")!;
    expect(src.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect([src.readUInt32BE(16), src.readUInt32BE(20)]).toEqual([16, 16 * row.clip.frameCount]);
    expect([atlas.readUInt32BE(16), atlas.readUInt32BE(20)]).toEqual([16 * row.clip.columns, 16 * row.clip.rows]);
    expect(sha(src)).toBe(row.source.sha256);
    expect(sha(atlas)).toBe(row.clip.atlasSha256);
    const info = JSON.parse(files.get("manifesto.json")!.toString("utf8"));
    expect(info.clip).toEqual(row.clip);
    expect(info.source).toEqual(row.source);
    expect(files.get("CREDITOS.txt")!.toString("utf8")).toContain(row.author);
    expect(files.get("LICENSE.txt")!.toString("utf8")).toContain("Attribution-ShareAlike 3.0 Unported");
    expect(files.get("LEIA-ME.txt")!.toString("utf8")).toContain("ImageRectOffset");
  });
}
