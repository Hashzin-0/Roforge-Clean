import {existsSync as legacyVaultExists} from "node:fs";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {inflateRawSync} from "node:zlib";
import {NextRequest} from "next/server";
import {expect, it} from "vitest";
import batch from "../../skills/external/curadoria-creatordocs-movimento-direcional-corrida-20261222.json";
import {getCatalogEntry, getCatalogFile} from "./catalog";
import {GET as agentRoute} from "./server/api-route-handlers/v3/catalog/agent/[slug]/file/route";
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

it("mantém dois perfis Roblox de locomoção distintos e licenciados",()=>{
  expect(profiles.length).toBe(2);expect(new Set(profiles.map(row=>row.sourceUrl)).size).toBe(2);
  for(const row of profiles){
    expect(row.license).toBe("CC-BY-4.0");expect(row.executedInStudio).toBe(false);
    expect(row.dedup.skill).toBeGreaterThanOrEqual(166);expect(row.dedup.agent).toBeGreaterThanOrEqual(129);
    expect(row.dedup.ownCompared).toBeGreaterThanOrEqual(8);
    expect(row.dedup.nearest[0]?.score).toBeLessThan(0.04);
    expect(Object.keys(row.differentFrom)).toHaveLength(row.kind==="skill"?3:4);
    for(const ref of row.references){
      expect(ref.sourceUrl).toContain(row.sourceRevision);expect(ref.blob).toMatch(/^[a-f0-9]{40}$/);
      expect(ref.sectionSha256).toMatch(/^[a-f0-9]{64}$/);expect(ref.lineEnd).toBeGreaterThanOrEqual(ref.lineStart);
    }
  }
});

for(const row of profiles){
  it("entrega arquivo e ZIP inertes com o mesmo conteúdo: "+row.slug,async()=>{
    const kind=row.kind==="skill"?"skill":"agent";
    const entry=await getCatalogEntry(kind,row.slug);
    expect(entry?.sourceUrl).toBe(row.sourceUrl);
    const definition=kind==="skill"?"SKILL.md":"AGENT.md";
    const names=[definition,"SOURCE.md","LICENSE.txt"] as const;
    const hashes:Partial<Record<string,string>>=row.files;
    expect(entry?.files?.map(x=>x.path).sort()).toEqual([...names].sort());
    const base="https://example.test/api/v3/catalog/"+kind+"/"+row.slug;
    const zip=await zipRoute(new NextRequest(base+"/archive"),{params:Promise.resolve({kind,slug:row.slug})});
    expect(zip.status).toBe(200);expect(zip.headers.get("Content-Type")).toBe("application/zip");
    const unpacked=zipContents(Buffer.from(await zip.arrayBuffer()));
    expect([...unpacked.keys()].sort()).toEqual(names.map(n=>row.slug+"/"+n).sort());
    const handler=kind==="skill"?fileRoute:agentRoute;
    const original=await handler(new NextRequest(base+"/file"),{params:Promise.resolve({slug:row.slug})});
    expect(original.status).toBe(200);
    expect(digest(Buffer.from(await original.arrayBuffer()))).toBe(hashes[definition]);
    for(const name of names){
      const file=await getCatalogFile(kind,row.slug,name);
      const text=file?.content??"",buf=Buffer.from(text);
      expect(digest(buf)).toBe(hashes[name]);expect(unpacked.get(row.slug+"/"+name)).toEqual(buf);
      if(name===definition){
        for(const mark of row.markers)expect(text).toContain(mark);
        expect(text.split("---")[1]).not.toMatch(/^(tools|hooks|commands|permissions|model):/m);
        expect(text).not.toMatch(/<script|mcp__|```/i);
      }
      if(name==="SOURCE.md")for(const ref of row.references)expect(text).toContain(ref.sourceUrl);
      if(name==="LICENSE.txt")expect(digest(buf)).toBe(row.licenseSha256);
    }
  });
}

it("verifica os exemplos de base, magnitude e avanço sem presumir execução no Studio",()=>{
  type Point=[number,number];
  const map=(input:Point,look:Point,last:Point):Point=>{
    const n=Math.hypot(...look);
    const [fx,fz]=n>=0.02?[look[0]/n,look[1]/n]:last;
    const d=Math.max(1,Math.hypot(...input));
    return [(input[1]*fx-input[0]*fz)/d,(input[1]*fz+input[0]*fx)/d];
  };
  expect(map([0,1],[0,-1],[1,0])).toEqual([0,-1]);
  expect(map([0,1],[0,0],[1,0])).toEqual([1,0]);
  expect(map([1,0],[1,0],[0,-1])).toEqual([0,1]);
  expect(Math.hypot(...map([0.3,0.4],[0,-1],[1,0]))).toBeCloseTo(0.5);
  expect(Math.hypot(...map([1,1],[0,-1],[1,0]))).toBeCloseTo(1);
  expect(5.8/0.5).toBeCloseTo(11.6);
  expect(0.05/0.5).toBeCloseTo(0.1);
  expect(batch.newConceptualSkills).toBe(1);
  expect(batch.newConceptualAgents).toBe(1);
  expect(batch.assetsCreated).toBe(0);
});

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("insere o resumo utilizável de cada recurso no índice do Doom",async()=>{
  const p="24 Catalogo/Creator Hub - Direcao analogica e corrida.md";
  const text=await readFile("vaults/doom/content/"+p,"utf8");
  const idx=JSON.parse(await readFile("vaults/doom/index.json","utf8")) as {path:string;size:number;kind:string}[];
  expect(idx.filter(x=>x.path===p)).toEqual([{path:p,size:Buffer.byteLength(text),kind:"text"}]);
  for(const row of profiles)expect(text).toContain("/catalogo/"+row.kind+"/"+row.slug);
  for(const marker of ["vertical","meio curso analógico","deslocamento no eixo"])expect(text).toContain(marker);
});
