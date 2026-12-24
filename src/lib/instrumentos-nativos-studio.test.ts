import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-instrumentos-nativos-studio-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const digest = (data: Buffer) => createHash("sha256").update(data).digest("hex");

function members(data: Buffer) {
  const files = new Map<string, Buffer>();
  let p = 0;
  while (p + 30 <= data.length && data.readUInt32LE(p) === 0x04034b50) {
    expect(data.readUInt16LE(p + 6) & 9).toBe(0);
    expect(data.readUInt16LE(p + 8)).toBe(8);
    const compressed = data.readUInt32LE(p + 18);
    const expanded = data.readUInt32LE(p + 22);
    const nl = data.readUInt16LE(p + 26);
    const start = p + 30 + nl + data.readUInt16LE(p + 28);
    const name = data.toString("ascii", p + 30, p + 30 + nl);
    expect(["layout.rbxmx", "CREDITOS.txt", "LEIA-ME.txt", "LICENSE.txt", "simbolo.png"]).toContain(name);
    expect(files.has(name)).toBe(false);
    expect(start + compressed).toBeLessThanOrEqual(data.length);
    const v = inflateRawSync(data.subarray(start, start + compressed), { maxOutputLength: 200_000 });
    expect(v.length).toBe(expanded);
    files.set(name, v);
    p = start + compressed;
  }
  expect(data.readUInt32LE(p)).toBe(0x02014b50);
  return files;
}
it("registra dois instrumentos, não seus botões, símbolos ou variantes", () => {
  expect(batch.map(r => r.buttons.length).sort((a,b) => a-b)).toEqual([5,12]);
  expect(new Set(batch.map(r => r.sourceUrl)).size).toBe(2);
  expect(new Set(batch.map(r => r.members["simbolo.png"])).size).toBe(2);
});
for (const r of batch) {
  it("preserva a autoria, o XML editável e os bytes da API: " + r.slug, async () => {
    expect(await getAssetEntry(r.slug)).toMatchObject({categories:["ui"],author:r.author,sourceUrl:r.sourceUrl,downloadUrl:r.downloadUrl,previewUrl:r.previewUrl,license:r.license});
    const preview=await readFile("public"+r.previewUrl);
    expect(digest(preview)).toBe(r.previewSha256);
    expect(preview.toString("ascii",8,12)).toBe("WEBP");
    const response=await assetDownload(new NextRequest("https://test.invalid/api/v3.5/assets/"+r.slug+"/download"),r.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    const packageBytes=Buffer.from(await response.arrayBuffer());
    expect(packageBytes.length).toBe(r.bytes);
    expect(digest(packageBytes)).toBe(r.sha256);
    const files=members(packageBytes);
    expect([...files.keys()].sort()).toEqual(Object.keys(r.members).sort());
    for (const [k,h] of Object.entries(r.members)) expect(digest(files.get(k)!)).toBe(h);
    const xml=files.get("layout.rbxmx")!.toString();
    const classes=[...xml.matchAll(/<Item class="([^"]+)"/g)].map(m=>m[1]);
    expect(classes).toHaveLength(r.sceneCount+3);
    expect(new Set(classes)).toEqual(new Set(["ScreenGui","Frame","UIAspectRatioConstraint","TextLabel","TextButton","ImageLabel"]));
    expect(classes.filter(c=>c==="TextButton").length).toBe(r.buttons.length);
    for(const name of r.buttons) expect(xml).toContain('name="Name">'+name+"</string>");
    expect(xml).not.toMatch(/Script|rbxassetid|https?:\/\//);
    expect(xml).toContain('<Content name="Image">');
    const img=files.get("simbolo.png")!;
    expect(img.subarray(0,8).toString("hex")).toBe("89504e470d0a1a0a");
    expect([img.readUInt32BE(16),img.readUInt32BE(20)]).toEqual([512,512]);
    const credit=files.get("CREDITOS.txt")!.toString();
    expect(credit).toContain(r.artist);
    expect(credit).toContain(r.sourceUrl);
    expect(credit).toContain(r.originalUrl);
    expect(credit).toContain(r.licenseUrl);
    expect(files.get("LICENSE.txt")!.toString()).toContain("Attribution 3.0 Unported");
    expect(files.get("LEIA-ME.txt")!.toString()).toContain("StarterGui");
  });
}
