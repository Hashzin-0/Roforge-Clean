import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-sprites-manuais-folclore-retratos-astros-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha = (value: Buffer) => createHash("sha256").update(value).digest("hex");

function unpack(data: Buffer) {
  const files = new Map<string, Buffer>();
  let offset = 0;
  while (offset + 30 <= data.length && data.readUInt32LE(offset) === 0x04034b50) {
    expect(data.readUInt16LE(offset + 6) & 9).toBe(0);
    expect(data.readUInt16LE(offset + 8)).toBe(8);
    const compressed = data.readUInt32LE(offset + 18);
    const raw = data.readUInt32LE(offset + 22);
    const nameLen = data.readUInt16LE(offset + 26);
    const start = offset + 30 + nameLen + data.readUInt16LE(offset + 28);
    expect(start + compressed).toBeLessThanOrEqual(data.length);
    const name = data.toString("ascii", offset + 30, offset + 30 + nameLen);
    expect(name).toMatch(/^(?:[a-z-]+\.png|manifesto\.json|CREDITOS\.txt|LEIA-ME\.txt|AVISO-ORIGINAL\.txt|LICENSE\.txt)$/);
    expect(files.has(name)).toBe(false);
    const member = inflateRawSync(data.subarray(start, start + compressed), { maxOutputLength: 400_000 });
    expect(member).toHaveLength(raw);
    files.set(name, member);
    offset = start + compressed;
  }
  expect(data.readUInt32LE(offset)).toBe(0x02014b50);
  return files;
}

it("conta 20 famílias CC0, não 27 imagens, expressões, peças ou quadros", () => {
  expect(batch).toHaveLength(20);
  expect(batch.filter((row) => row.family === "folk")).toHaveLength(11);
  expect(batch.filter((row) => row.family === "vn")).toHaveLength(3);
  expect(batch.filter((row) => row.family === "vega")).toHaveLength(1);
  expect(batch.filter((row) => row.family === "planets")).toHaveLength(5);
  expect(new Set(batch.flatMap((row) => row.images.map((image) => image.sha256))).size).toBe(27);
  expect(batch.every((row) => row.category === "2d" && row.license === "CC0-1.0")).toBe(true);
});

for (const row of batch) {
  it("faz download de PNG original com dimensões, licença e créditos: " + row.slug, async () => {
    const entry = await getAssetEntry(row.slug);
    expect(entry?.categories).toEqual(["2d"]);
    expect(entry?.license).toBe(row.license);
    expect(entry?.sourceUrl).toBe(row.sourceUrl);
    expect(entry?.downloadUrl).toBe(row.file);
    expect(entry?.previewUrl).toBe(row.preview);
    expect(entry?.author).toBe(row.author);
    const preview = await readFile("public" + row.preview);
    expect(preview.toString("ascii", 8, 12)).toBe("WEBP");
    expect(sha(preview)).toBe(row.previewSha256);
    const resp = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(resp.status).toBe(200);
    expect(resp.headers.get("content-type")).toBe("application/zip");
    const data = Buffer.from(await resp.arrayBuffer());
    expect(data).toHaveLength(row.bytes);
    expect(sha(data)).toBe(row.sha256);
    const files = unpack(data);
    expect([...files.keys()].sort()).toEqual(Object.keys(row.membersSha256).sort());
    for (const [name, hash] of Object.entries(row.membersSha256)) {
      const file = files.get(name);
      if (!file) throw Error("Membro ausente: " + name);
      expect(sha(file)).toBe(hash);
    }
    const contract = JSON.parse(files.get("manifesto.json")?.toString("utf8") ?? "{}");
    const cr = files.get("CREDITOS.txt")?.toString("utf8") ?? "";
    const lic = files.get("LICENSE.txt")?.toString("utf8") ?? "";
    expect(contract.source).toEqual(row.upstream);
    expect(contract.images).toEqual(row.images);
    expect(contract.grid).toEqual(row.grid);
    expect(cr).toContain(row.author);
    expect(cr).toContain(row.sourceUrl);
    expect(lic).toContain("CC0 1.0 Universal");
    const readme = files.get("LEIA-ME.txt")?.toString("utf8") ?? "";
    expect(readme).toContain("Roblox Studio");
    expect(readme).toContain("Sem outra engine");

    for (const image of row.images) {
      const png = files.get(image.file);
      if (!png) throw Error("PNG ausente: " + image.file);
      expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
      expect(png.toString("ascii", 12, 16)).toBe("IHDR");
      expect(png.readUInt32BE(16)).toBe(image.width);
      expect(png.readUInt32BE(20)).toBe(image.height);
      expect(png).toHaveLength(image.bytes);
      expect(sha(png)).toBe(image.sha256);
    }
    if (row.family === "folk") {
      expect(row.images).toHaveLength(1);
      expect(row.images[0].sourcePath).toContain("Overworld Sprites/");
      expect(row.images[0].sourcePath).not.toContain("Battle Sprites/");
      expect(row.grid).toMatchObject({ cell: [24, 24], columns: 3, rows: 4, frameCount: 12 });
    }
    if (row.family === "vn") {
      const notice = files.get("AVISO-ORIGINAL.txt")?.toString("latin1");
      expect(notice).toContain("Released by r4v3nm1nd");
      expect(row.images).toHaveLength(2);
    }
    if (row.family === "vega") {
      expect(row.images).toHaveLength(5);
      expect(new Set(row.images.map((image) => image.file))).toContain("perna-parte-inferior.png");
    }
  });
}
