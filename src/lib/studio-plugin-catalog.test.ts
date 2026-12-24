import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {describe,expect,it} from "vitest";
import source from "../../plugins/catalog.json";
import {getStudioPluginCards,parseStudioPluginRegistry} from "./studio-plugin-catalog";

describe("Plugins curados do Roblox Studio",()=>{
 it("mantém um trilho independente da comunidade, com pacote local e revisão transparente",async()=>{
  const cards=getStudioPluginCards();
  expect(cards.map(card=>card.slug)).toEqual(expect.arrayContaining(["ksa-accessibility-preflight","attribute-clipboard"]));
  const entries=parseStudioPluginRegistry(source);
  for(const item of cards){
   expect(item.kind).toBe("plugin");
   expect(item.review).toBe("static-only");
   expect(item.permissions.length).toBeGreaterThan(0);
   const url=item.downloadUrl;
   if(!url)throw new Error("Pacote local ausente.");
   expect(url).toMatch(/^\/downloads\/studio-plugins\/[a-z0-9.-]+\.zip$/);
   const bytes=await readFile("public"+url);
   expect(bytes).toHaveLength(item.sizeBytes);
   expect(createHash("sha256").update(bytes).digest("hex")).toBe(item.sha256);
   expect(bytes.readUInt32LE(0)).toBe(0x04034b50);
   const row=entries.find(entry=>entry.slug===item.slug);
   if(!row)throw new Error("Registro curado não encontrado.");
   for(const name of [row.artifact.file,"LICENSE.txt","ORIGEM.txt"])expect(bytes.includes(Buffer.from(name))).toBe(true);
  }
 });
 it("rejeita metadados inválidos e não usa uma URL de pacote fornecida pelo registro",()=>{
  const src=source[0];
  expect(()=>parseStudioPluginRegistry([src,src])).toThrow();
  expect(()=>parseStudioPluginRegistry([{...src,slug:"nome/com/barra"}])).toThrow();
  expect(()=>parseStudioPluginRegistry([{...src,sourceUrl:"https://example.test/latest"}])).toThrow();
  expect(()=>parseStudioPluginRegistry([{...src,platform:"Blender"}])).toThrow();
  expect(()=>parseStudioPluginRegistry([{...src,downloadUrl:"https://example.test/arquivo.zip"}])).toThrow();
 });
});
