import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {NextRequest} from "next/server";
import {describe,expect,it} from "vitest";
import {assetSchema,getAssetEntry,getAssetIndex} from "./resource-catalog";
import {assetDownloadInfo} from "./asset-download-info";
import {shelfAssetPreview} from "./catalog-shelf-projection";
import {assetDownload} from "./server/catalog-domain-api";

describe("modelos e materiais curados",()=>{
 it("mantém o GLB original e permite baixá-lo pelo catálogo",async()=>{
  const item=await getAssetEntry("khronos-fox-animated-glb");
  expect(item?.categories).toEqual(["3d","animations"]);
  const raw=await readFile("public/assets/files/curadoria-20261221/khronos-fox-animated-glb.glb");
  expect(raw.subarray(0,4).toString()).toBe("glTF");
  expect(createHash("sha256").update(raw).digest("hex")).toBe("d97044e701822bac5a62696459b27d7b375aada5de8574ed4362edbba94771f7");
  const response=await assetDownload(new NextRequest("https://example.test/fox"),"khronos-fox-animated-glb");
  expect(response.status).toBe(200);
  expect(Buffer.from(await response.arrayBuffer())).toEqual(raw);
 },30000);
 it("entrega ZIP original por um host fixo e rejeita formatos inválidos",async()=>{
  const list=await getAssetIndex("materials");
  const item=list.find(x=>x.remote?.provider==="ambientcg");
  if(item?.remote?.provider!=="ambientcg")throw new Error("Material do lote ausente");
  const path="/api/v3.5/assets/"+item.slug+"/download";
  expect(shelfAssetPreview(item).downloadUrl).toBe(path);
  expect(assetDownloadInfo(item).downloads?.[0].url).toBe(path);
  const response=await assetDownload(new NextRequest("https://example.test"+path),item.slug);
  expect(response.status).toBe(307);
  expect(response.headers.get("location")).toBe("https://ambientcg.com/get?file="+item.remote.assetId+"_1K-JPG.zip");
  const invalid=await assetDownload(new NextRequest("https://example.test"+path+"?part=2"),item.slug);
  expect(invalid.status).toBe(400);
  expect(assetSchema.safeParse({...item,remote:{provider:"ambientcg",assetId:"../../origem-falsa"}}).success).toBe(false);
 },30000);
});
