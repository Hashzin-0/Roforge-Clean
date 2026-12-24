import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {NextRequest} from "next/server";
import {expect,it} from "vitest";
import batch from "../../assets/curadoria-rigs-independentes-jogos-20261222.json";
import {getAssetEntry} from "./resource-catalog";
import {fetchAssetChunk} from "./server/asset-fetch";
import {assetDownload} from "./server/catalog-domain-api";

const sha=(data:Buffer)=>createHash("sha256").update(data).digest("hex");

it("conta uma única vez cada família com geometria e ação distintas",async()=>{
  expect(batch.items).toHaveLength(7);
  expect(new Set(batch.items.map(r=>r.geometrySha256)).size).toBe(batch.items.length);
  expect(new Set(batch.items.map(r=>r.keySha256)).size).toBe(batch.items.length);
  for(const p of batch.packs){
    const b=await readFile(p.path);
    expect(sha(b)).toBe(p.sha256);
    expect(b.length).toBe(p.bytes);
  }
});

for(const row of batch.items){
  it("entrega GLB de clipe único com créditos: "+row.slug,async()=>{
    const entry=await getAssetEntry(row.slug);
    if(entry?.remote?.provider!=="member")throw new Error("GLB indisponível");
    expect(entry.categories).toEqual(["animations","3d"]);
    expect(entry.license).toBe(row.license);
    expect(entry.sourceUrl).toBe(row.sourceUrl);
    expect(entry.remote).toEqual(row.delivery);
    const url="https://example.test/api/v3.5/assets/"+row.slug+"/download";
    for(const preview of [true,false]){
      const r=await assetDownload(new NextRequest(url+(preview?"?preview=1":"")),row.slug);
      expect(r.status).toBe(200);
      expect(r.headers.get("content-type")).toBe("model/gltf-binary");
      expect(r.headers.get("content-disposition")).toMatch(preview?/^inline/:/^attachment/);
      const glb=Buffer.from(await r.arrayBuffer());
      expect(glb.toString("ascii",0,4)).toBe("glTF");
      expect(glb.readUInt32LE(4)).toBe(2);
      expect(glb.readUInt32LE(8)).toBe(row.bytes);
      expect(glb.length).toBe(row.bytes);
      expect(sha(glb)).toBe(row.sha256);
      const data=JSON.parse(glb.toString("utf8",20,20+glb.readUInt32LE(12))) as {
        asset:{extras:{license:string;sourceSha256:string;author:string;sourceUrl:string}};
        animations:{name:string;channels:unknown[]}[];
        meshes:unknown[];
        skins?:{joints:number[]}[];
        images?:{bufferView:number;uri?:string}[];
      };
      expect(data.animations).toHaveLength(1);
      expect(data.animations[0].name).toBe(row.retainedClip);
      expect(data.animations[0].channels).toHaveLength(row.channels);
      expect(data.skins?.map(s=>s.joints.length)??[]).toEqual(row.jointCounts);
      expect(data.meshes.length).toBeGreaterThan(0);
      expect(data.images?.every(i=>i.uri===undefined&&Number.isInteger(i.bufferView))??true).toBe(true);
      expect(data.asset.extras).toMatchObject({license:row.license,sourceSha256:row.sourceSha256,author:row.author,sourceUrl:row.sourceUrl});
    }
    const hash=createHash("sha256");
    let offset:number|null=0;
    let length=0;
    while(offset!==null){
      const chunk:Awaited<ReturnType<typeof fetchAssetChunk>>=await fetchAssetChunk(entry,offset);
      expect(chunk.offset).toBe(offset);
      const data=Buffer.from(chunk.data,"base64");
      expect(data.length).toBeGreaterThan(0);
      length+=data.length;
      expect(length).toBeLessThanOrEqual(row.bytes);
      hash.update(data);
      offset=chunk.nextOffset;
    }
    expect(length).toBe(row.bytes);
    expect(hash.digest("hex")).toBe(row.sha256);
  });
}
