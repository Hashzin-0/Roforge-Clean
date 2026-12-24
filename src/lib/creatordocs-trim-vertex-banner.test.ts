import {existsSync as legacyVaultExists} from "node:fs";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {inflateRawSync} from "node:zlib";
import {NextRequest} from "next/server";
import {expect, it} from "vitest";
import batch from "../../skills/external/curadoria-creatordocs-trim-vertex-banner-20261222.json";
import {getCatalogEntry} from "./catalog";
import {GET as fileRoute} from "./server/api-route-handlers/v3/catalog/skill/[slug]/file/route";
import {GET as zipRoute} from "./server/api-route-handlers/v3/catalog/[kind]/[slug]/archive/route";

const profiles=batch.catalogProfiles;
const digest=(bytes:Uint8Array|string)=>createHash("sha256").update(bytes).digest("hex");

function zipContents(buf:Buffer){
  const files=new Map<string,Buffer>();let pos=0;
  while(pos+30<=buf.length&&buf.readUInt32LE(pos)===0x04034b50){
    const method=buf.readUInt16LE(pos+8),size=buf.readUInt32LE(pos+18);
    const len=buf.readUInt16LE(pos+26),extra=buf.readUInt16LE(pos+28);
    const name=buf.toString("utf8",pos+30,pos+30+len);
    const start=pos+30+len+extra;const end=start+size;
    expect(end).toBeLessThanOrEqual(buf.length);expect(files.has(name)).toBe(false);
    if(method!==0&&method!==8)throw Error("método ZIP inesperado");
    files.set(name,method===8?inflateRawSync(buf.subarray(start,end)):buf.subarray(start,end));pos=end;
  }
  return files;
}

it("mantém três fluxos distintos de produção Roblox, com licença e referências pinadas",()=>{
  expect(profiles.length).toBe(3);expect(new Set(profiles.map(row=>row.sourceUrl)).size).toBe(3);
  for(const row of profiles){
    expect(row.license).toBe("CC-BY-4.0");expect(row.executedInStudio).toBe(false);
    expect(row.dedup.skill).toBeGreaterThanOrEqual(142);expect(row.dedup.agent).toBeGreaterThanOrEqual(108);
    expect(row.dedup.ownCompared).toBeGreaterThanOrEqual(8);
    expect(row.dedup.nearest[0]?.score).toBeLessThan(0.04);
    expect(Object.keys(row.differentFrom)).toHaveLength(3);
    for(const ref of row.references){
      expect(ref.sourceUrl).toContain(row.sourceRevision);expect(ref.blob).toMatch(/^[a-f0-9]{40}$/);
      expect(ref.sectionSha256).toMatch(/^[a-f0-9]{64}$/);expect(ref.lineEnd).toBeGreaterThanOrEqual(ref.lineStart);
    }
  }
});

for(const row of profiles){
  it("entrega arquivo e ZIP inertes com o mesmo conteúdo: "+row.slug,async()=>{
    const entry=await getCatalogEntry("skill",row.slug);
    expect(entry?.sourceUrl).toBe(row.sourceUrl);
    const names=["SKILL.md","SOURCE.md","LICENSE.txt"] as const;
    expect(entry?.files?.map(x=>x.path).sort()).toEqual([...names].sort());
    const base="https://example.test/api/v3/catalog/skill/"+row.slug;
    const zip=await zipRoute(new NextRequest(base+"/archive"),{params:Promise.resolve({kind:"skill",slug:row.slug})});
    expect(zip.status).toBe(200);expect(zip.headers.get("Content-Type")).toBe("application/zip");
    const unpacked=zipContents(Buffer.from(await zip.arrayBuffer()));
    expect([...unpacked.keys()].sort()).toEqual(names.map(n=>row.slug+"/"+n).sort());
    for(const name of names){
      const res=await fileRoute(new NextRequest(base+"/file?path="+name),{params:Promise.resolve({slug:row.slug})});
      expect(res.status).toBe(200);
      const buf=Buffer.from(await res.arrayBuffer()),text=buf.toString("utf8");
      expect(digest(buf)).toBe(row.files[name]);expect(unpacked.get(row.slug+"/"+name)).toEqual(buf);
      if(name==="SKILL.md"){
        for(const mark of row.markers)expect(text).toContain(mark);
        expect(text.split("---")[1]).not.toMatch(/^(tools|hooks|commands|permissions|model):/m);
        expect(text).not.toMatch(/<script|mcp__|```/i);
      }
      if(name==="SOURCE.md"){
        for(const ref of row.references)expect(text).toContain(ref.sourceUrl);
        if(row.supplementalReference)expect(text).toContain(row.supplementalReference.url);
      }
      if(name==="LICENSE.txt")expect(digest(buf)).toBe(row.licenseSha256);
    }
  });
}

it("confere largura da faixa UV, janela Crop/Fit e distinção de referências externas",()=>{
  expect([144+8,224-8].map(p=>p/512)).toEqual([0.296875,0.421875]);
  const crop=Math.max(360/1200,450/600);
  const visible=360/crop;
  expect([visible,(1200-visible)/2,(1200+visible)/2]).toEqual([480,360,840]);
  const fit=Math.min(360/1200,450/600);
  expect([1200*fit,600*fit]).toEqual([360,180]);
  expect(profiles[0]?.references[0]?.path).toBe("content/en-us/art/blender.md");
  expect(profiles[2]?.supplementalReference?.use).toContain("nenhum conteúdo do Figma empacotado");
});

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("insere o resumo utilizável de cada skill no índice do Doom",async()=>{
  const p="24 Catalogo/Creator Hub - Trim cor por vertice e banner.md";
  const text=await readFile("vaults/doom/content/"+p,"utf8");
  const idx=JSON.parse(await readFile("vaults/doom/index.json","utf8")) as {path:string;size:number;kind:string}[];
  expect(idx.filter(x=>x.path===p)).toEqual([{path:p,size:Buffer.byteLength(text),kind:"text"}]);
  for(const row of profiles)expect(text).toContain("/catalogo/skill/"+row.slug);
  for(const marker of ["152 a 216 px","Color Attributes","x = 360 a 840"])expect(text).toContain(marker);
});
