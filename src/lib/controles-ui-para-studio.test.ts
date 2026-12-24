import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-interfaces-carvalho-pergaminho-toque-20261222.json";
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
    expect(name).toMatch(/^(?:[a-z_0-9-]+\.png|layout\.rbxmx|manifesto\.json|CREDITOS\.txt|LEIA-ME\.txt|AVISO-ORIGINAL\.txt|LICENSE\.txt)$/);
    expect(files.has(name)).toBe(false);
    const member = inflateRawSync(data.subarray(start, start + compressed), { maxOutputLength: 400_000 });
    expect(member).toHaveLength(raw);
    files.set(name, member);
    offset = start + compressed;
  }
  expect(data.readUInt32LE(offset)).toBe(0x02014b50);
  return files;
}

it("conta três famílias nativas, não suas 38 texturas ou os quadros de animação", () => {
  expect(batch).toHaveLength(3);
  expect(new Set(batch.map((r) => r.sourceUrl)).size).toBe(3);
  const originals = batch.flatMap((r) => r.images.map((i) => i.sha256));
  expect(originals).toHaveLength(38);
  expect(new Set(originals).size).toBe(38);
  const form = batch.find((r) => r.slug.includes("carvalho"));
  expect(form?.images.find((i) => i.file === "button_medium_normal.png")?.sliceCenter).toEqual([4,3,36,14]);
  expect(batch.find((r) => r.slug.includes("dialogo"))?.animationStrip).toMatchObject({frameWidth:9, frameHeight:11, frames:6});
});

for (const row of batch) {
  it("entrega imagem, arquivo nativo e originais verificáveis: " + row.slug, async () => {
    const item = await getAssetEntry(row.slug);
    expect(item).toMatchObject({categories:["ui"],author:row.author,sourceUrl:row.sourceUrl,license:"CC0-1.0",downloadUrl:row.file,previewUrl:row.preview});
    const thumb = await readFile("public"+row.preview);
    expect(sha(thumb)).toBe(row.previewSha256);
    expect(thumb.toString("ascii",8,12)).toBe("WEBP");
    const resp = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/"+row.slug+"/download"),row.slug);
    expect(resp.status).toBe(200);
    expect(resp.headers.get("content-type")).toBe("application/zip");
    const b = Buffer.from(await resp.arrayBuffer());
    expect(sha(b)).toBe(row.sha256);expect(b).toHaveLength(row.bytes);
    const files = unpack(b);
    expect([...files.keys()].sort()).toEqual(Object.keys(row.membersSha256).sort());
    for (const [name, digest] of Object.entries(row.membersSha256)) expect(sha(files.get(name)!)).toBe(digest);
    expect(files.get("LICENSE.txt")?.toString()).toContain("CC0 1.0 Universal");
    expect(files.get("CREDITOS.txt")?.toString()).toContain(row.sourceUrl);
    expect(files.get("CREDITOS.txt")?.toString()).toContain(row.source.process);
    expect(files.get("LEIA-ME.txt")?.toString()).toContain("Sem esses IDs");
    expect(files.has("AVISO-ORIGINAL.txt")).toBe(!!row.source.originalNotice);
    const contract = JSON.parse(files.get("manifesto.json")!.toString());
    expect(contract.images).toEqual(row.images);expect(contract.scene).toEqual(row.scene);
    const xml = files.get("layout.rbxmx")!.toString();
    expect(xml).toContain('class="ScreenGui"');expect(xml).toContain('class="UIAspectRatioConstraint"');
    expect(xml).not.toMatch(/Script|rbxassetid|https?:\/\//);
    expect([...xml.matchAll(/class="Image(?:Button|Label)"/g)]).toHaveLength(row.scene.length);
    expect([...xml.matchAll(/class="TextLabel"/g)]).toHaveLength(row.labels.length);
    for (const img of row.images) {
      const png = files.get(img.file)!;expect(sha(png)).toBe(img.sha256);
      expect(png.subarray(0,8).toString("hex")).toBe("89504e470d0a1a0a");
      expect([png.readUInt32BE(16),png.readUInt32BE(20)]).toEqual([img.width,img.height]);
      if (img.sliceCenter) {const [l,t,r,b]=img.sliceCenter;expect(l).toBeLessThan(r);expect(t).toBeLessThan(b);expect(r).toBeLessThanOrEqual(img.width);expect(b).toBeLessThanOrEqual(img.height);}
    }
    for (const node of row.scene) {
      expect(files.has(node.file)).toBe(true);expect(xml).toContain('>'+node.name+'</string>');
      expect(node.rect[0]+node.rect[2]).toBeLessThanOrEqual(row.canvas[0]);
      expect(node.rect[1]+node.rect[3]).toBeLessThanOrEqual(row.canvas[1]);
      if (node.pressedImage) expect(files.has(node.pressedImage)).toBe(true);
      if (node.hoverImage) expect(files.has(node.hoverImage)).toBe(true);
    }
  });
}
