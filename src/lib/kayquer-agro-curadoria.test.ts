import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {expect,it,vi} from "vitest";
import batch from "../../assets/curadoria-kayquer-agro-20261221.json";
import {assetDownload} from "./server/catalog-domain-api";
import {openModelUrl} from "./open-models";
import {fetchAssetChunk} from "./server/asset-fetch";
import {downloadOpenModel} from "./server/open-model-download";
import {getAssetEntry} from "./resource-catalog";
import {NextRequest} from "next/server";

const sha=(bytes:Buffer)=>createHash("sha256").update(bytes).digest("hex");
it("cadastra 27 modelos agro CC0 com prévias locais verificáveis",async()=>{
 expect(batch).toHaveLength(27);
 expect(new Set(batch.map(x=>x.binaryChunkSha256)).size).toBe(batch.length);
 for(const row of batch){
  const asset=await getAssetEntry(row.slug);
  expect(asset?.categories).toEqual(["3d"]);
  expect(asset?.license).toBe("CC0-1.0");
  expect(asset?.previewUrl).toBe(row.previewPath);
  expect(sha(await readFile("public"+row.previewPath))).toBe(row.previewSha256);
  expect(asset?.downloadUrl).toBeUndefined();
  expect(asset?.remote).toEqual({provider:"open-library",source:"kayquer-agro",path:row.sourceFile,id:row.sha256,bytes:row.bytes});
  if(asset?.remote?.provider!=="open-library")throw Error("Fonte ausente");
  expect(openModelUrl(asset.remote)).toBe(
   "https://raw.githubusercontent.com/kayquer/agribusiness-agriculture-3d-props/"+row.sourceCommit+"/"+row.sourceFile,
  );
 }
},30_000);

it("verifica a integridade do download remoto inteiro e identifica blocos",async()=>{
 const asset=await getAssetEntry(batch[0].slug);
 if(asset?.remote?.provider!=="open-library")throw Error("Fonte ausente");
 const bytes=Buffer.alloc(24);
 bytes.write("glTF");bytes.writeUInt32LE(2,4);bytes.writeUInt32LE(bytes.length,8);
 const remote={...asset.remote,id:sha(bytes),bytes:bytes.length};
 expect(()=>openModelUrl({...remote,path:"models/../asset.glb"})).toThrow();
 expect(()=>openModelUrl({...remote,path:"https://example.test/model.glb"})).toThrow();
 expect(()=>openModelUrl({...remote,bytes:4_000_001})).toThrow();
 const fetcher=vi.fn(async()=>new Response(new Uint8Array(bytes)));
 expect(await downloadOpenModel(remote,fetcher)).toEqual(bytes);
 const corrupt=Buffer.from(bytes);corrupt[23]=42;
 await expect(downloadOpenModel(remote,vi.fn(async()=>new Response(new Uint8Array(corrupt))))).rejects.toThrow("SOURCE_MISMATCH");
 const chunk=await fetchAssetChunk({...asset,remote},0,1,vi.fn(async()=>new Response(new Uint8Array(bytes),{status:206,headers:{"Content-Range":"bytes 0-23/24"}})));
 expect(chunk).toMatchObject({sha256:remote.id,totalBytes:24,nextOffset:null});
});

const fixtureDir=process.env.ROFORGE_AGRO_FIXTURES;
it.skipIf(!fixtureDir)("serve, pelo handler, todos os arquivos obtidos da origem fixada",async()=>{
 const known=new Map(batch.map(row=>[row.sourceFile,row]));
 vi.stubGlobal("fetch",vi.fn(async(input:string)=>{
  const url=new URL(input);
  const key=url.pathname.split("/").slice(4).join("/");
  if(url.hostname!=="raw.githubusercontent.com"||!known.has(key))throw Error("Fonte inesperada");
  return new Response(new Uint8Array(await readFile(fixtureDir+"/"+key)));
 }));
 try{
  for(const row of batch){
   const res=await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/"+row.slug+"/download"),row.slug);
   expect(res.status).toBe(200);
   expect(res.headers.get("content-type")).toBe("model/gltf-binary");
   expect(sha(Buffer.from(await res.arrayBuffer()))).toBe(row.sha256);
  }
 }finally{vi.unstubAllGlobals();}
},30_000);
