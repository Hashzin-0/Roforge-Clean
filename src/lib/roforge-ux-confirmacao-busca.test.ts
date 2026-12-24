import {existsSync as legacyVaultExists} from "node:fs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import record from "../../assets/curadoria-roforge-ux-confirmacao-busca-20261222.json";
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

it("disponibiliza um único asset UX com roteiro, matriz anônima e cena sem execução",async()=>{
  const asset=await getAssetEntry(record.slug);
  expect(asset?.categories).toEqual(["ux"]);
  expect(asset?.sourceUrl).toBe(record.sourceUrl);
  expect(asset?.license).toBe("CC-BY-4.0");
  const res=await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/"+record.slug+"/download"),record.slug);
  expect(res.status).toBe(200);
  expect(res.headers.get("content-type")).toBe("application/zip");
  const zip=Buffer.from(await res.arrayBuffer());
  expect(zip.length).toBe(record.bytes);expect(sha(zip)).toBe(record.sha256);
  const members=unpack(zip);
  expect([...members.keys()].sort()).toEqual(["LICENSE.txt","SOURCE.txt","agregado.csv","manifesto.json","roteiro.md","storyboard.rbxmx"]);
  for(const [name,hash] of Object.entries(record.membersSha256))expect(sha(members.get(name)!)).toBe(hash);
  const rbx=members.get("storyboard.rbxmx")!.toString("utf8");
  const classes=[...rbx.matchAll(/<Item class="([^"]+)"/g)].map(x=>x[1]);
  expect(classes).toHaveLength(record.prototype.itemCount);
  expect([...new Set(classes)].sort()).toEqual(record.prototype.classSet);
  expect(classes.filter(x=>x==="ScreenGui")).toHaveLength(3);
  expect(classes.filter(x=>x==="TextBox")).toHaveLength(3);
  expect(rbx).not.toMatch(/(?:ModuleScript|LocalScript|RemoteEvent|HttpService|rbxasset|https?:)/);
  for(const state of record.prototype.states)expect(rbx).toContain(state);
  const csv=members.get("agregado.csv")!.toString("utf8").trim().split("\n");
  expect(csv).toHaveLength(7);
  expect(csv[0]).toBe("versao,entrada,tentativas_validas,confirmou_uma_vez,confirmou_duplicado,fechou_sem_enviar,foco_perdido,inconclusivas");
  expect(csv.slice(1).every(l=>l.split(",").slice(2).every(v=>v===""))).toBe(true);
  expect(sha(await readFile("public"+record.preview))).toBe(record.previewSha256);
});

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("expõe roteiro e downloads no índice Doom sem contar estados como itens",async()=>{
  const p="24 Catalogo/UX - Storyboard de busca multientrada.md";
  const body=await readFile("vaults/doom/content/"+p,"utf8");
  const index=JSON.parse(await readFile("vaults/doom/index.json","utf8")) as {path:string;size:number;kind:string}[];
  expect(index.filter(x=>x.path===p)).toEqual([{path:p,size:Buffer.byteLength(body),kind:"text"}]);
  expect(body).toContain("/api/v3.5/assets/"+record.slug+"/download");
  expect(record.prototype.studioTested).toBe(false);
});
