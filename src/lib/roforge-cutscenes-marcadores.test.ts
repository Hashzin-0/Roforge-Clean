import {existsSync as legacyVaultExists} from "node:fs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-roforge-cutscenes-marcadores-20261222.json";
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


const allow = new Set(["Model","Folder","Part","Attachment"]);
it("entrega duas famílias autorais de planejamento, não cópias de cor",()=>{
  expect(batch.conceptualAssets).toBe(2);
  expect(new Set(batch.items.map(i=>i.family)).size).toBe(2);
  expect(new Set(batch.items.map(i=>i.modelSha256)).size).toBe(2);
  expect(batch.items.map(i=>i.classes.Part)).toEqual([16,12]);
  expect(batch.items.every(i=>i.classes.Attachment===4 && !i.verifiedInStudio)).toBe(true);
});

for (const item of batch.items) {
  it("serve um modelo editável e íntegro: " + item.slug, async () => {
    expect(await getAssetEntry(item.slug)).toMatchObject({origin:"own",author:"Roforge",license:"MIT",categories:["3d","roblox"],
      downloadUrl:item.download,previewUrl:item.preview});
    const req = new NextRequest("https://roforge.local/api/v3.5/assets/" + item.slug + "/download");
    const response = await assetDownload(req,item.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    const zip = Buffer.from(await response.arrayBuffer());
    expect(zip.length).toBe(item.zipBytes);
    expect(sha(zip)).toBe(item.zipSha256);
    const files = unzip(zip);
    expect([...files.keys()].sort()).toEqual(Object.keys(item.memberHashes).sort());
    for (const [name, hash] of Object.entries(item.memberHashes)) expect(sha(files.get(name)!)).toBe(hash);
    const xml = files.get("MARCADORES.rbxmx")!;
    expect(sha(xml)).toBe(item.modelSha256);
    const text = xml.toString("utf8");
    expect(text).toContain('<roblox version="4">');
    expect(text).not.toMatch(/<!DOCTYPE|<!ENTITY|rbxassetid|class="(?:LocalScript|ModuleScript|Script|Camera|RemoteEvent)"/i);
    const nodes = [...text.matchAll(/<Item class="([^"]+)" referent="([^"]+)">/g)];
    expect(nodes.every(x => allow.has(x[1]))).toBe(true);
    const types = Object.fromEntries(Object.keys(item.classes).map(c => [c,nodes.filter(e => e[1] === c).length]));
    expect(types).toEqual(item.classes);
    const tags = ["Anchored","CanCollide","CanTouch","CanQuery","CastShadow"] as const;
    for(const tag of tags){
      const pattern=new RegExp('<bool name="'+tag+'">'+(tag==="Anchored"?"true":"false")+"</bool>","g");
      expect([...text.matchAll(pattern)]).toHaveLength(item.classes.Part);
    }
    expect(text).not.toMatch(/<Ref |<ProtectedString/);
    const markers=JSON.parse(files.get("MARCAS.json")!.toString("utf8"));
    expect(markers.markers).toEqual(item.markers);
    expect(item.markers.map(m=>m.order)).toEqual([1,2,3,4]);
    expect(sha(files.get("LICENSE.txt")!)).toBe(batch.licenseSha256);
    expect(files.get("LICENSE.txt")!.toString()).toContain("MIT License");
    expect(files.get("LEIA-ME.md")!.toString()).toContain("não uma captura do Studio");
    const preview = await readFile("public"+item.preview);
    expect(sha(preview)).toBe(item.previewSha256);
    expect(preview.toString("ascii",8,12)).toBe("WEBP");
  });
}

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("o Doom registra o que já existia, sem somar as entradas antigas como novos itens",async()=>{
  const path="24 Catalogo/Cutscenes Roblox - Marcadores e cobertura.md";
  const bytes=await readFile("vaults/doom/content/"+path);
  const idx=JSON.parse(await readFile("vaults/doom/index.json","utf8")) as Array<{path:string;size:number;kind:string}>;
  expect(idx.filter(x=>x.path===path)).toEqual([{path,size:bytes.length,kind:"text"}]);
  for(const s of ["creatordocs-cutscene-marcador-luz-entrega","easycutscenes-revisor-controle-pos-cena","cutsceneservice-planos-filas-e-retorno-roblox","sem pacote novo aprovado"])expect(bytes.toString("utf8")).toContain(s);
});
