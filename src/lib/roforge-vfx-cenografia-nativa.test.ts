import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-roforge-vfx-cenografia-nativa-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";
const sha = (x: Buffer) => createHash("sha256").update(x).digest("hex");

function unzip(z: Buffer) {
  const m = new Map<string, Buffer>();
  let off = 0;
  while (z.readUInt32LE(off) === 0x04034b50) {
    expect(z.readUInt16LE(off + 6)).toBe(0);
    expect(z.readUInt16LE(off + 8)).toBe(8);
    const comp = z.readUInt32LE(off + 18);
    const size = z.readUInt32LE(off + 22);
    const len = z.readUInt16LE(off + 26);
    const start = off + 30 + len + z.readUInt16LE(off + 28);
    const name = z.toString("ascii", off + 30, off + 30 + len);
    expect(m.has(name)).toBe(false);
    expect(name).toMatch(/^[a-zA-Z0-9_.-]+$/);
    const data = inflateRawSync(z.subarray(start, start + comp), { maxOutputLength: size });
    expect(data).toHaveLength(size);
    m.set(name, data);
    off = start + comp;
  }
  expect(z.readUInt32LE(off)).toBe(0x02014b50);
  return m;
}


const allow = new Set(["Model","Part","Attachment","Beam","ParticleEmitter","SpotLight","SurfaceLight","PointLight"]);
const textures = new Set(["rbxasset://textures/particles/sparkles_main.dds","rbxasset://textures/particles/smoke_main.dds"]);

it("entrega dez famílias autorais distintas e nenhum ID externo", () => {
  expect(batch.items).toHaveLength(10);
  expect(new Set(batch.items.map(i => i.modelSha256)).size).toBe(10);
  expect(new Set(batch.items.map(i => i.configurationSignature)).size).toBe(10);
  expect(new Set(batch.items.map(i => i.family)).size).toBe(10);
  expect(batch.items.filter(i => i.textureReferences.length > 0)).toHaveLength(4);
});

for (const item of batch.items) {
  it("serve um modelo editável e íntegro: " + item.slug, async () => {
    expect(await getAssetEntry(item.slug)).toMatchObject({origin:"own",author:"Roforge",license:"MIT",categories:["vfx"],
      downloadUrl:item.download,previewUrl:item.preview});
    const req = new NextRequest("https://roforge.local/api/v3.5/assets/" + item.slug + "/download");
    const response = await assetDownload(req,item.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    const zip = Buffer.from(await response.arrayBuffer());
    expect(zip.length).toBe(item.zipBytes);
    expect(sha(zip)).toBe(item.zipSha256);
    const files = unzip(zip);
    expect([...files.keys()].sort()).toEqual(Object.keys(item.membersSha256).sort());
    for (const [name, hash] of Object.entries(item.membersSha256)) expect(sha(files.get(name)!)).toBe(hash);
    const xml = files.get("efeito.rbxmx")!;
    expect(sha(xml)).toBe(item.modelSha256);
    expect(xml.length).toBe(item.modelBytes);
    const text = xml.toString("utf8");
    expect(text).toContain('<roblox version="4">');
    expect(text).not.toMatch(/<!DOCTYPE|<!ENTITY|rbxassetid|class="(?:LocalScript|ModuleScript|Script)"/i);
    const nodes = [...text.matchAll(/<Item class="([^"]+)" referent="([^"]+)">/g)];
    expect(nodes.every(x => allow.has(x[1]))).toBe(true);
    const types = Object.fromEntries(Object.keys(item.classes).map(c => [c,nodes.filter(e => e[1] === c).length]));
    expect(types).toEqual(item.classes);
    const attachmentRefs = new Set(nodes.filter(a => a[1] === "Attachment").map(a => a[2]));
    for (const a of text.matchAll(/<Ref name="Attachment[01]">([^<]+)<\/Ref>/g)) expect(attachmentRefs.has(a[1])).toBe(true);
    const used = [...new Set([...text.matchAll(/<uri>([^<]+)<\/uri>/g)].map(s => s[1]))].sort();
    expect(used.every(x => textures.has(x))).toBe(true);
    expect(used).toEqual(item.textureReferences);
    expect(item.visibleBudget.estimatedMaxLiveParticles).toBeLessThanOrEqual(60);
    expect(sha(files.get("LICENSE.txt")!)).toBe(item.licenseSha256);
    expect(files.get("LICENSE.txt")!.toString()).toContain("MIT License");
    expect(files.get("LEIA-ME.md")!.toString()).toContain("não uma captura do Studio");
    const preview = await readFile("public"+item.preview);
    expect(sha(preview)).toBe(item.previewSha256);
    expect(preview.toString("ascii",8,12)).toBe("WEBP");
  });
}
