import {existsSync as legacyVaultExists} from "node:fs";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {inflateRawSync} from "node:zlib";
import {NextRequest} from "next/server";
import {expect, it} from "vitest";
import batch from "../../skills/external/curadoria-modelagem-estatica-preflight-20261222.json";
import {getCatalogEntry,getCatalogFile} from "./catalog";
import {GET as skillRoute} from "./server/api-route-handlers/v3/catalog/skill/[slug]/file/route";
import {GET as agentRoute} from "./server/api-route-handlers/v3/catalog/agent/[slug]/file/route";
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

it("publica quatro tarefas distintas de modelagem estática que não executam ações",()=>{
  expect(profiles).toHaveLength(4);
  expect(profiles.filter(x=>x.kind==="skill")).toHaveLength(2);
  expect(profiles.filter(x=>x.kind==="agent")).toHaveLength(2);
  for(const row of profiles){
    expect(row.license).toBe("MIT");
    expect(row.studioTested).toBe(false);
    expect(row.historicalProfilesCompared).toBeGreaterThanOrEqual(290);
    expect(row.nearest[0]?.score).toBeLessThan(.055);
    for(const ref of row.references){
      expect(ref.sourceUrl).toMatch(/^https:\/\/(?:docs\.blender\.org|create\.roblox\.com)\//);
      expect(ref.documentSha256).toMatch(/^[a-f0-9]{64}$/);
    }
  }
});

for(const row of profiles) {
  it("entrega conteúdo e ZIP com licença exigida: "+row.slug,async()=>{
    if(row.kind!=="skill"&&row.kind!=="agent") throw Error("categoria inesperada");
    const kind=row.kind;
    const names=[kind==="skill"?"SKILL.md":"AGENT.md","SOURCE.md","LICENSE.txt"] as const;
    const entry=await getCatalogEntry(kind,row.slug);
    expect(entry?.sourceUrl).toBe(row.sourceUrl);
    expect(entry?.installCommands??[]).toEqual([]);
    expect(entry?.files?.map(x=>x.path).sort()).toEqual([...names].sort());
    const base="https://example.test/api/v3/catalog/"+kind+"/"+row.slug;
    const res=await zipRoute(new NextRequest(base+"/archive"),{params:Promise.resolve({kind,slug:row.slug})});
    expect(res.status).toBe(200);
    const li=zipContents(Buffer.from(await res.arrayBuffer()));
    expect([...li.keys()].sort()).toEqual(names.map(n=>row.slug+"/"+n).sort());
    const primary=await (kind==="agent"?agentRoute:skillRoute)(new NextRequest(base+"/file"),{params:Promise.resolve({slug:row.slug})});
    expect(primary.status).toBe(200);
    expect(digest(Buffer.from(await primary.arrayBuffer()))).toBe(row.files[names[0]]);
    for(const n of names) {
      const record=await getCatalogFile(kind,row.slug,n);
      const body=record?.content??"";
      expect(digest(body)).toBe(row.files[n]);
      expect(li.get(row.slug+"/"+n)).toEqual(Buffer.from(body));
      if(n===names[0]){
        expect(body.split("---")[1]).not.toMatch(/^(tools|hooks|commands|permissions|model):/m);
        expect(body).not.toMatch(/<script|https?:|javascript:|mcp__/i);
        for(const m of row.markers)expect(body).toContain(m);
      }
      if(n==="SOURCE.md")for(const ref of row.references)expect(body).toContain(ref.sourceUrl);
      if(n==="LICENSE.txt")expect(body).toContain("MIT License");
    }
  });
}

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("liga as duas skills e os dois perfis documentais ao índice do Doom",async()=>{
  const p="24 Catalogo/Modelagem estatica - preflight de UV e malha.md";
  const text=await readFile("vaults/doom/content/"+p,"utf8");
  const idx=JSON.parse(await readFile("vaults/doom/index.json","utf8")) as {path:string;size:number;kind:string}[];
  expect(idx.filter(x=>x.path===p)).toEqual([{path:p,size:Buffer.byteLength(text),kind:"text"}]);
  for(const row of profiles)expect(text).toContain("/catalogo/"+row.kind+"/"+row.slug);
});
