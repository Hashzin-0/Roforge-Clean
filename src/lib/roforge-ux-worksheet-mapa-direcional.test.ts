import {existsSync as legacyVaultExists} from "node:fs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import record from "../../assets/curadoria-roforge-ux-mapa-direcional-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";
const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");

function unpack(zip:Buffer){
  const files=new Map<string,Buffer>();let cursor=0;
  while(cursor+30<=zip.length && zip.readUInt32LE(cursor)===0x04034b50){
    expect(zip.readUInt16LE(cursor+6)&9).toBe(0);
    expect(zip.readUInt16LE(cursor+8)).toBe(8);
    const bytes=zip.readUInt32LE(cursor+18), len=zip.readUInt16LE(cursor+26);
    const start=cursor+30+len+zip.readUInt16LE(cursor+28);
    expect(start+bytes).toBeLessThan(zip.length);
    const name=zip.toString("utf8",cursor+30,cursor+30+len);
    expect(files.has(name)).toBe(false);
    files.set(name,inflateRawSync(zip.subarray(start,start+bytes),{maxOutputLength:40000}));
    cursor=start+bytes;
  }
  return files;
}

it("entrega worksheet UX em ZIP com 64 cenários previstos, sem resultados inventados",async()=>{
  const item=await getAssetEntry(record.slug);
  expect(item?.sourceUrl).toBe(record.sourceUrl);
  expect(item?.license).toBe("CC-BY-4.0");
  expect(item?.categories).toEqual(["ux"]);
  const request=new NextRequest("https://example.test/api/v3.5/assets/"+record.slug+"/download");
  const response=await assetDownload(request,record.slug);
  expect(response.status).toBe(200);expect(response.headers.get("content-type")).toBe("application/zip");
  const zip=Buffer.from(await response.arrayBuffer());expect(zip.length).toBe(record.bytes);expect(sha(zip)).toBe(record.sha256);
  const files=unpack(zip);
  expect([...files.keys()].sort()).toEqual(["LICENSE.txt","LEIA-ME.md","SOURCE.txt","manifesto.json","matriz.html","verificacao.csv"].sort());
  for(const [n,d] of Object.entries(record.membersSha256))expect(sha(files.get(n)!)).toBe(d);
  const parts=files.get("verificacao.csv")!.toString("utf8").trim().split("\n");
  expect(parts.shift()).toBe("layout,entrada,origem,direcao,destino_esperado,destino_observado,foco_visivel,resultado");
  expect(parts).toHaveLength(64);expect(new Set(parts).size).toBe(64);
  const rows=parts.map(l=>l.split(","));
  expect(rows.every(r=>r.length===8 && r.slice(5).every(v=>v===""))).toBe(true);
  expect(rows.find(r=>r.slice(0,4).join(",")==="grade-2x2,gamepad,Mapa,Baixo")?.[4]).toBe("Ajuda");
  expect(rows.find(r=>r.slice(0,4).join(",")==="coluna-1x4,teclado,Mapa,Baixo")?.[4]).toBe("Itens");
  const html=files.get("matriz.html")!.toString("utf8");
  expect(html.match(/<table>/g)).toHaveLength(2);
  expect(html).toContain('scope="row"');
  expect(html).not.toMatch(/<script|<iframe|<form|https?:|\son\w+=/i);
  expect(sha(await readFile("public"+record.preview))).toBe(record.previewSha256);
});

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("indexa a orientação no Doom e não a apresenta como resultados de dispositivo",async()=>{
  const p="24 Catalogo/UX - Worksheet mapa direcional.md";
  const text=await readFile("vaults/doom/content/"+p,"utf8");
  const index=JSON.parse(await readFile("vaults/doom/index.json","utf8")) as {path:string;size:number;kind:string}[];
  expect(index.filter(x=>x.path===p)).toEqual([{path:p,size:Buffer.byteLength(text),kind:"text"}]);
  expect(text).toContain("/api/v3.5/assets/"+record.slug+"/download");
  expect(record.prototype.studioTested).toBe(false);
});
