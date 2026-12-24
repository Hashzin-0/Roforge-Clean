import {existsSync as legacyVaultExists} from "node:fs";
import {expect,it,vi} from "vitest";
vi.mock("node:fs/promises",{spy:true});
import {readFile} from "node:fs/promises";
import {join} from "node:path";
vi.mock("next/cache",()=>({unstable_cache:(callback:(...args:unknown[])=>unknown)=>callback}));
import {getVaultEntry,getVaultIndex} from "./resource-catalog";
import {doomMountRoot,isDoomTextSource,mountPath,scopeDoomWikilinks} from "./doom-mounted-vaults";
import {archiveVantaFiles,getVantaArchiveOmissions,getVantaArchiveParts,getVantaFiles,readVantaFile,resolveVaultWikilinks} from "./vault-files";

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("expõe o conteúdo dos cofres que permitem redistribuição, mantendo downloads individuais",async()=>{
 const sources=(await getVaultIndex()).filter(isDoomTextSource);
 expect(sources.length).toBeGreaterThanOrEqual(14);
 const combined=await getVantaFiles("doom");
 expect(combined).toHaveLength((await getVaultEntry("doom"))!.itemCount!);
 const integrated=combined.filter(row=>row.path.startsWith(doomMountRoot+"/"));
 const expected=(await Promise.all(sources.map(async source=>(await getVantaFiles(source.slug))
  .map(row=>mountPath(source.slug,row.path))))).flat();
 expect(integrated.map(x=>x.path).sort()).toEqual(expected.sort());
 const source="mintcodes-manual-roblox", home="00 Start Here/Home.md";
 const original=await readVantaFile(source,home);
 const mounted=await readVantaFile("doom",mountPath(source,home));
 expect(original?.toString("utf8")).toContain("MintCodes");
 expect(original?.toString("utf8")).not.toContain(doomMountRoot);
 expect(mounted?.toString("utf8")).toContain("MintCodes");
 expect(mounted?.toString("utf8")).toContain("[["+mountPath(source,""));
 expect(resolveVaultWikilinks(mounted!.toString("utf8"),"doom",combined)).toContain("/catalogo/vault/doom/arquivo/");
 for(const bad of [mountPath(source,"../manifest.json"),mountPath(source,".obsidian/plugins/p/main.js"),mountPath(source,"not-found.md"),mountPath("vanta-v2-5",home),mountPath("doom",home)]){
  expect(await readVantaFile("doom",bad)).toBeNull();
 }
 expect(isDoomTextSource({...sources[0],availability:"unreleased"})).toBe(false);
 expect(isDoomTextSource({...sources[0],redistribution:"restricted"})).toBe(false);
});

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("entrega todos os arquivos integrados em partes ZIP que funcionam offline",async()=>{
 const files=await getVantaFiles("doom"),integrated=files.filter(x=>x.path.startsWith(doomMountRoot+"/"));
 const parts=await getVantaArchiveParts("doom"),omit=await getVantaArchiveOmissions("doom");
 const omittedPaths=new Set(omit.map(file=>file.path));
 const packed=files.filter(file=>!omittedPaths.has(file.path));
 let offset=0;
 const offline=new Map<string,Buffer>();
 for(const part of parts){
  const page=packed.slice(offset,offset+part.fileCount);offset+=part.fileCount;
  if(!page.some(x=>x.path.startsWith(doomMountRoot+"/")))continue;
  expect(page.every(x=>x.path.startsWith(doomMountRoot+"/"))).toBe(true);
  expect(part.integrated).toBe(true);
  const readSpy=vi.mocked(readFile);
  readSpy.mockClear();
  const zip=await archiveVantaFiles("doom",part.number);
  const manifest=join(process.cwd(),"vaults","doom","index.json");
  expect(readSpy.mock.calls.filter(([path])=>path===manifest).length).toBeLessThanOrEqual(1);
  if(!zip)throw Error("parte integrada ausente");
  expect(zip.length).toBeLessThanOrEqual(4_400_000);
  let p=0;
  while(zip.readUInt32LE(p)===0x04034b50){
   const nameSize=zip.readUInt16LE(p+26),extra=zip.readUInt16LE(p+28),size=zip.readUInt32LE(p+18);
   const name=zip.toString("utf8",p+30,p+30+nameSize);
   p+=30+nameSize+extra;
   expect(offline.has(name)).toBe(false);
   offline.set(name,zip.subarray(p,p+size));p+=size;
  }
 }
 expect([...offline.keys()].sort()).toEqual(integrated.map(x=>"doom/"+x.path).sort());
 for(const item of integrated){
  const payload=offline.get("doom/"+item.path);
  expect(payload?.length).toBe(item.size);
  expect(payload).toEqual(await readVantaFile("doom",item.path));
 }
},30_000);

it("namespaceia wikilinks sem confundir nomes repetidos nem alterar exemplos",()=>{
 const index=[{path:"Guia/Home.md",kind:"text" as const,size:1},{path:"Outra/Home.md",kind:"text" as const,size:1}];
 const input="[[Guia/Home#Introdução|Guia]] [[Home|Ambíguo]]\n`[[Guia/Home]]`\n```md\n[[Guia/Home]]\n```";
 expect(scopeDoomWikilinks(input,"meu-cofre",index)).toBe("[["+mountPath("meu-cofre","Guia/Home.md")+"#Introdução|Guia]] Ambíguo\n`[[Guia/Home]]`\n```md\n[[Guia/Home]]\n```");
});
