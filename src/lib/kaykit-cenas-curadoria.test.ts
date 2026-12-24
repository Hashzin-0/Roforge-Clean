import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {NextRequest} from "next/server";
import {expect,it} from "vitest";
import batch from "../../assets/curadoria-kaykit-cenas-20261221.json";
import {getAssetEntry} from "./resource-catalog";
import {assetDownload} from "./server/catalog-domain-api";

it("entrega os modelos de cidade, interiores e cozinha CC0 com a malha e a textura originais",async()=>{
 const sha=(b:Buffer)=>createHash("sha256").update(b).digest("hex");
 expect(new Set(batch.map(row=>row.geometrySha256)).size).toBe(batch.length);
 expect(new Set(batch.map(row=>row.positionSha256)).size).toBe(batch.length);
 expect(batch).toHaveLength(49);
 for(const row of batch){
  const item=await getAssetEntry(row.slug);
  expect(item?.license).toBe("CC0-1.0");
  expect(item?.categories).toEqual(["3d"]);
  expect(item?.previewUrl).toBe(row.file);
  const bytes=await readFile("public"+row.file);
  expect(bytes.length).toBe(row.bytes);
  expect(sha(bytes)).toBe(row.sha256);
  expect(bytes.subarray(0,4).toString()).toBe("glTF");
  expect(bytes.readUInt32LE(4)).toBe(2);
  expect(bytes.readUInt32LE(8)).toBe(bytes.length);
  const jsonEnd=20+bytes.readUInt32LE(12);
  type Document={buffers:{byteLength:number;uri?:string}[]; images:{uri?:string;bufferView:number}[]; bufferViews:{byteOffset:number;byteLength:number}[]};
  const doc=JSON.parse(bytes.subarray(20,jsonEnd).toString()) as Document;
  expect(doc.buffers[0].uri).toBeUndefined();
  expect(doc.images[0].uri).toBeUndefined();
  const bmp=jsonEnd+8, image=doc.bufferViews[doc.images[0].bufferView];
  expect(image.byteOffset).toBe(row.modelBytes);
  expect(image.byteLength).toBe(row.textureBytes);
  expect(sha(bytes.subarray(bmp,bmp+row.modelBytes))).toBe(row.geometrySha256);
  expect(sha(bytes.subarray(bmp+image.byteOffset,bmp+image.byteOffset+image.byteLength))).toBe(row.textureSha256);
  const response=await assetDownload(new NextRequest("https://example.test/assets/"+row.slug+"/download"),row.slug);
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("model/gltf-binary");
  expect(sha(Buffer.from(await response.arrayBuffer()))).toBe(row.sha256);
 }
},30000);
