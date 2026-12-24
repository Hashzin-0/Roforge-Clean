import {describe,expect,it} from "vitest";
import {getCatalogArchive,getCatalogEntry,getCatalogFile,getCatalogIndex} from "./catalog";

describe("acervo externo de produção Roblox",()=>{
 it("lista seis skills e três agentes com pacotes separados",async()=>{
  // Pin the initial packages; later imports intentionally grow this category.
  const original=new Set([
   "rodesigner-roblox-match-flow","rodesigner-roblox-cinematics","rodesigner-roblox-data-saves",
   "rodesigner-roblox-audio","luumen-luau-types","luumen-luau-performance",
   "claudeblox-art-director","claudeblox-lighting-director","claudeblox-sound-designer",
  ]);
  const records=(await getCatalogIndex()).filter(record=>original.has(record.slug));
  expect(records.every(record=>record.category==="Produção Roblox")).toBe(true);
  expect(records.filter(record=>record.kind==="skill")).toHaveLength(6);
  expect(records.filter(record=>record.kind==="agent")).toHaveLength(3);
  expect(new Set(records.map(record=>record.slug)).size).toBe(9);
  for(const record of records){
   expect(record.origin).toBe("external");
   const detail=await getCatalogEntry(record.kind,record.slug);
   expect(detail?.content).toMatch(/^---/);
   expect(detail?.files?.some(file=>file.path==="LICENSE.txt")).toBe(true);
   if(record.kind!=="skill"&&record.kind!=="agent")throw new Error("Tipo inesperado");
   expect((await getCatalogArchive(record.kind,record.slug))?.subarray(0,2).toString()).toBe("PK");
   if(record.kind==="skill"){
    expect((await getCatalogFile("skill",record.slug,"SKILL.md"))?.content).toBe(detail?.content);
   }else{
    expect(detail?.downloadUrl).toMatch(/^https:\/\/raw\.githubusercontent\.com\/Claudeblox\//);
    expect(detail?.files?.every(file=>!file.url)).toBe(true);
   }
  }
 });
});
