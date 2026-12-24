import {describe,expect,it,vi} from "vitest";
import {createHash} from "node:crypto";
import {loadOpenModels,openModelUrl,type OpenModelSource} from "./open-models";
import {downloadOpenModel} from "./server/open-model-download";
import {fetchAssetChunk} from "./server/asset-fetch";
import polygonal from "../../assets/open-models/020.json";
describe("Modelos externos CC0",()=>{
 it("preserva o acervo anterior e adiciona os GLBs verificados do Polygonal Mind",async()=>{
  const items=await loadOpenModels();
  expect(items).toHaveLength(10000+polygonal.length);
  expect(polygonal.length).toBeGreaterThan(0);
  expect(new Set(items.map(x=>x.slug)).size).toBe(items.length);
  for(const item of items){
   expect(item.remote?.provider).toBe("open-library");
   if(item.remote?.provider==="open-library")expect(openModelUrl(item.remote)).toMatch(/^https:\/\/(?:cdn\.mint\.gg|raw\.githubusercontent\.com)\//);
  }
 });
 it("rejeita caminhos e origens arbitrárias",()=>{
  expect(()=>openModelUrl({provider:"open-library",source:"papy",path:"../private.glb",id:"a".repeat(40),bytes:12})).toThrow();
  expect(()=>openModelUrl({provider:"open-library",source:"mint",path:"https://example.com",id:"a".repeat(64),bytes:12})).toThrow();
 });
 it("verifica tamanho, cabeçalho e identidade Git do GLB",async()=>{
  const bytes=Buffer.alloc(12);bytes.write("glTF");bytes.writeUInt32LE(2,4);bytes.writeUInt32LE(12,8);
  const id=createHash("sha1").update("blob 12\0").update(bytes).digest("hex");
  const item:OpenModelSource={provider:"open-library",source:"papy",path:"packs/test/models/sample/sample.glb",id,bytes:12};
  expect(await downloadOpenModel(item,vi.fn(async()=>new Response(bytes)))).toEqual(bytes);
  await expect(downloadOpenModel({...item,id:"a".repeat(40)},vi.fn(async()=>new Response(bytes)))).rejects.toThrow("SOURCE_MISMATCH");
  await expect(downloadOpenModel(item,vi.fn(async()=>new Response("bad")))).rejects.toThrow();
 });

 it("verifica SHA-256 dos arquivos Polygonal Mind e fornece o checksum também pelo MCP",async()=>{
  const asset=(await loadOpenModels()).find(item=>item.remote?.provider==="open-library"&&item.remote.source==="polygonal");
  expect(asset?.remote?.provider).toBe("open-library");
  if(!asset||asset.remote?.provider!=="open-library")throw new Error("Falta o lote Polygonal Mind");
  const bytes=Buffer.alloc(24);
  bytes.write("glTF");bytes.writeUInt32LE(2,4);bytes.writeUInt32LE(bytes.length,8);
  const id=createHash("sha256").update(bytes).digest("hex");
  const remote={...asset.remote,id,bytes:bytes.length};
  const url=openModelUrl(remote);
  expect(url).toMatch(/^https:\/\/raw\.githubusercontent\.com\/ToxSam\/cc0-models-Polygonal-Mind\/[a-f0-9]{40}\/projects\//);
  expect(()=>openModelUrl({...remote,path:"projects/pack/../sample.glb"})).toThrow();
  expect(()=>openModelUrl({...remote,bytes:4000001})).toThrow();
  expect(await downloadOpenModel(remote,vi.fn(async()=>new Response(bytes)))).toEqual(bytes);
  const corrupt=Buffer.from(bytes);corrupt[23]=3;
  await expect(downloadOpenModel(remote,vi.fn(async()=>new Response(corrupt)))).rejects.toThrow("SOURCE_MISMATCH");
  const chunk=await fetchAssetChunk({...asset,remote},0,1,vi.fn(async()=>new Response(bytes,{status:206,headers:{"Content-Range":"bytes 0-23/24"}})));
  expect(chunk).toMatchObject({sha256:id,totalBytes:24,nextOffset:null});
 });
});
