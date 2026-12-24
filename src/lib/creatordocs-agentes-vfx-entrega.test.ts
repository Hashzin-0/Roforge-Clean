import {existsSync as legacyVaultExists} from "node:fs";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {inflateRawSync} from "node:zlib";
import {NextRequest} from "next/server";
import {expect, it} from "vitest";
import batch from "../../skills/external/curadoria-creatordocs-agentes-vfx-entrega-20261222.json";
import {getCatalogEntry, getCatalogFile} from "./catalog";
import {GET as fileRoute} from "./server/api-route-handlers/v3/catalog/agent/[slug]/file/route";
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

it("mantém três revisores distintos de entrega VFX Roblox, com licença e referências pinadas",()=>{
  expect(profiles.length).toBe(3);expect(new Set(profiles.map(row=>row.sourceUrl)).size).toBe(3);
  for(const row of profiles){
    expect(row.license).toBe("CC-BY-4.0");expect(row.executedInStudio).toBe(false);
    expect(row.dedup.skill).toBeGreaterThanOrEqual(142);expect(row.dedup.agent).toBeGreaterThanOrEqual(111);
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
    const entry=await getCatalogEntry("agent",row.slug);
    expect(entry?.installCommands ?? []).toEqual([]);
    expect(entry?.sourceUrl).toBe(row.sourceUrl);
    const names=["AGENT.md","SOURCE.md","LICENSE.txt"] as const;
    expect(entry?.files?.map(x=>x.path).sort()).toEqual([...names].sort());
    const base="https://example.test/api/v3/catalog/agent/"+row.slug;
    const zip=await zipRoute(new NextRequest(base+"/archive"),{params:Promise.resolve({kind:"agent",slug:row.slug})});
    expect(zip.status).toBe(200);expect(zip.headers.get("Content-Type")).toBe("application/zip");
    const unpacked=zipContents(Buffer.from(await zip.arrayBuffer()));
    expect([...unpacked.keys()].sort()).toEqual(names.map(n=>row.slug+"/"+n).sort());
    const markdown=await fileRoute(new NextRequest(base+"/file"),{params:Promise.resolve({slug:row.slug})});
    expect(markdown.status).toBe(200);
    expect(markdown.headers.get("content-disposition")).toBe('attachment; filename="AGENT.md"');
    expect(digest(Buffer.from(await markdown.arrayBuffer()))).toBe(row.files["AGENT.md"]);
    for(const name of names){
      const file=await getCatalogFile("agent",row.slug,name);
      const text=file?.content ?? "";
      const buf=Buffer.from(text);
      expect(digest(buf)).toBe(row.files[name]);expect(unpacked.get(row.slug+"/"+name)).toEqual(buf);
      if(name==="AGENT.md"){
        for(const mark of row.markers)expect(text).toContain(mark);
        expect(text.split("---")[1]).not.toMatch(/^(tools|hooks|commands|permissions|model):/m);
        expect(text).not.toMatch(/<script|https?:|javascript:|mcp__|```/i);
      }
      if(name==="SOURCE.md")for(const ref of row.references)expect(text).toContain(ref.sourceUrl);
      if(name==="LICENSE.txt")expect(digest(buf)).toBe(row.licenseSha256);
    }
  });
}

it("confere a janela ilustrativa com duas emissões e os controles de custo e cor",()=>{
  const bursts=[{t:0,n:12,minMs:360,maxMs:500},{t:320,n:9,minMs:360,maxMs:500}];
  const interval=(now:number)=>{
    const alive=bursts.filter(b=>now>=b.t);
    return [
      alive.filter(b=>now-b.t<b.minMs).reduce((n,b)=>n+b.n,0),
      alive.filter(b=>now-b.t<b.maxMs).reduce((n,b)=>n+b.n,0),
    ];
  };
  expect(interval(320)).toEqual([21,21]);
  expect(interval(400)).toEqual([9,21]);
  expect(interval(530)).toEqual([9,9]);
  expect(11.1-8.7).toBeCloseTo(2.4);
  expect(new Set([0,1].flatMap(global=>[0,1].map(local=>global*2+local))).size).toBe(4);
  expect(profiles[0]?.references.some(r=>r.path.endsWith("ParticleEmitter.yaml"))).toBe(true);
  expect(profiles[1]?.references.some(r=>r.path.endsWith("performance-optimization/improve.md"))).toBe(true);
  expect(profiles[2]?.references.some(r=>r.path.endsWith("PostEffect.yaml"))).toBe(true);
});

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("insere o resumo utilizável de cada agente no índice do Doom",async()=>{
  const p="24 Catalogo/Creator Hub - Revisores de entrega VFX.md";
  const text=await readFile("vaults/doom/content/"+p,"utf8");
  const idx=JSON.parse(await readFile("vaults/doom/index.json","utf8")) as {path:string;size:number;kind:string}[];
  expect(idx.filter(x=>x.path===p)).toEqual([{path:p,size:Buffer.byteLength(text),kind:"text"}]);
  for(const row of profiles)expect(text).toContain("/catalogo/agent/"+row.slug);
  for(const marker of ["9 a 21 partículas","2,4 ms","quatro combinações"])expect(text).toContain(marker);
});
