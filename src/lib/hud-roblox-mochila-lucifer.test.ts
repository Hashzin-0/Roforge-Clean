import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-hud-roblox-mochila-lucifer-20261222.json";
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
    expect(name).toMatch(/^(?:[a-z0-9-]+\.(?:png|rbxmx)|manifesto\.json|CREDITOS\.txt|LEIA-ME\.txt|README-ORIGINAL\.txt|LICENSE\.txt)$/);
    expect(files.has(name)).toBe(false);
    const member = inflateRawSync(data.subarray(start, start + compressed), { maxOutputLength: 300_000 });
    expect(member).toHaveLength(raw);
    files.set(name, member);
    offset = start + compressed;
  }
  expect(data.readUInt32LE(offset)).toBe(0x02014b50);
  return files;
}

it("registra um modelo nativo e cinco famílias agrupadas de HUD pixel", () => {
  expect(batch).toHaveLength(6);
  expect(batch.filter((row) => row.model)).toHaveLength(1);
  expect(new Set(batch.flatMap((row) => row.images.map((image) => image.sha256))).size).toBe(11);
  expect(batch.every((row) => row.category === "ui")).toBe(true);
});

for (const row of batch) {
  it("serve entrega importável no Roblox com licença e proveniência: " + row.slug, async () => {
    const entry = await getAssetEntry(row.slug);
    expect(entry?.categories).toEqual(["ui"]);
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
    expect(contract.upstream).toEqual(row.upstream);
    expect(cr).toContain(row.author);
    if (row.model) {
      expect(lic).toContain("MIT License");
      expect(contract.model).toEqual(row.model);
      const xml = files.get(row.model.file)?.toString("utf8") ?? "";
      expect(xml).toContain("<roblox version=\"4\">");
      const counts = new Map<string, number>();
      for (const match of xml.matchAll(/<Item class="([^"]+)" referent="([^"]+)">/g)) {
        counts.set(match[1], (counts.get(match[1]) ?? 0) + 1);
      }
      expect(Object.fromEntries(counts)).toEqual(row.model.classes);
      expect(xml.match(/<Item /g)).toHaveLength(row.model.totalInstances);
      expect(xml.match(/<string name="Name">Pilha_\d+<\/string>/g)).toHaveLength(8);
      expect(xml.match(/<string name="Name">Atalho_\d+<\/string>/g)).toHaveLength(3);
      expect(xml).toContain('<bool name="TextEditable">false</bool>');
      expect(xml).not.toMatch(/class="(?:Script|LocalScript|ModuleScript|ObjectValue|ImageLabel)"|\b(?:rbxasset|https?:\/\/)|name="(?:Source|Image|ImageContent|FontFace)"/i);
      expect(row.images).toHaveLength(0);
    } else {
      expect(lic).toContain("CC0 1.0 Universal");
      expect(files.get("README-ORIGINAL.txt")?.toString("utf8")).toContain("Commissioned from: Baldur");
      expect(contract.images).toEqual(row.images);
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
    }
  });
}
