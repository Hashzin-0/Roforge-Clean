import {describe,it,expect,vi} from "vitest";
import {fetchAssetChunk,ASSET_CHUNK_BYTES} from "./asset-fetch";
import type {AssetItem} from "../resource-catalog";
const item:AssetItem={
 slug:"sketchfab-"+"a".repeat(32),title:"Model",description:"Model",categories:["3d"],
 origin:"external",author:"Artist",license:"CC0",sourceUrl:"https://sketchfab.com/",
 tags:[],format:"GLB",previewKind:"none",availability:"available",
 remote:{provider:"sketchfab",uid:"a".repeat(32),path:"glbs/000-000/"+"a".repeat(32)+".glb"}
};
describe("Download público em trechos",()=>{
 it("retorna bytes base64 e o próximo deslocamento",async()=>{
  const fetcher=vi.fn(async()=>new Response(new Uint8Array([1,2,3]),{status:206,headers:{"content-range":"bytes 0-2/3"}}));
  const result=await fetchAssetChunk(item,0,1,fetcher);
  expect(result).toMatchObject({data:"AQID",bytes:3,totalBytes:3,nextOffset:null});
  expect(fetcher.mock.calls[0]).toBeDefined();
 });
 it("rejeita redirecionamentos para hosts não autorizados",async()=>{
  const fetcher=vi.fn(async()=>new Response(null,{status:302,headers:{location:"https://localhost/private"}}));
  await expect(fetchAssetChunk(item,0,1,fetcher)).rejects.toThrow("HOST_NOT_ALLOWED");
  expect(fetcher).toHaveBeenCalledTimes(1);
 });
 it("rejeita respostas sem intervalo e deslocamentos inválidos",async()=>{
  const fetcher=vi.fn(async()=>new Response("ignored",{status:200}));
  await expect(fetchAssetChunk(item,0,1,fetcher)).rejects.toThrow("RANGE_UNAVAILABLE");
  await expect(fetchAssetChunk(item,-1,1,fetcher)).rejects.toThrow("INVALID_INPUT");
  expect(ASSET_CHUNK_BYTES).toBe(131072);
 });
});
