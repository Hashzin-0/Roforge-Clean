import {createHash} from "node:crypto";
import {readFileSync,readdirSync,lstatSync} from "node:fs";
import {join} from "node:path";
import {describe,expect,it} from "vitest";
import {officialCatalogLabel,isVerifiedCatalogResource} from "./catalog-verification";
import receipts from "./data/catalog-audit-receipts.json";

function list(root:string,prefix=""):string[]{
 return readdirSync(join(root,prefix),{withFileTypes:true}).flatMap(entry=>{
  const path=prefix?prefix+"/"+entry.name:entry.name;
  if(entry.isDirectory())return list(root,path);
  if(!entry.isFile())throw new Error("Entrada não auditada: "+path);
  return [path];
 }).sort();
}
describe("selo com evidência por versão",()=>{
 it.each(Object.entries(receipts))("confere os bytes de %s", (key,receipt)=>{
  expect(isVerifiedCatalogResource({resourceKey:key})).toBe(true);
  expect(receipt.review).toBe(key.startsWith("catalog:asset:")?"supported-format-clean":"no-static-indicators");
  expect(receipt.antivirus).toBe("clean");
  expect(receipt.engine).toBe("clamav+yara");
  const names=Object.keys(receipt.files).sort();
  if(receipt.scope==="tree")expect(list(receipt.root)).toEqual(names);
  for(const [path,expected] of Object.entries(receipt.files)){
   expect(path.split("/").every(part=>part&&part!==".."&&part!==".")).toBe(true);
   const absolute=join(receipt.root,path);
   expect(lstatSync(absolute).isFile()).toBe(true);
   expect(createHash("sha256").update(readFileSync(absolute)).digest("hex")).toBe(expected);
  }
 });
 it("não infere aprovação por origem, índice, status de publicação ou item vizinho",()=>{
  const audited=Object.keys(receipts)[0];
  expect(isVerifiedCatalogResource({origin:"own"})).toBe(false);
  expect(isVerifiedCatalogResource({resourceKey:"catalog:asset:unscanned",origin:"own"})).toBe(false);
  expect(isVerifiedCatalogResource({resourceKey:"community:abc"})).toBe(false);
  expect(isVerifiedCatalogResource({resourceKey:audited,submissionId:"abc"})).toBe(false);
  expect(isVerifiedCatalogResource({resourceKey:audited,origin:"community"})).toBe(false);
 });
});

it("sela só recursos oficiais do conjunto autorizado, sem confundir origem com auditoria",()=>{
 const api={resourceKey:"catalog:api:core-health",origin:"own"};
 expect(officialCatalogLabel(api)).toBe("API oficial");
 expect(isVerifiedCatalogResource(api)).toBe(false);
 expect(officialCatalogLabel({resourceKey:"catalog:api:roblox-open-cloud",origin:"external"})).toBeUndefined();
 expect(officialCatalogLabel({...api,submissionId:"123"})).toBeUndefined();
 expect(officialCatalogLabel({resourceKey:"catalog:mcp:roforge",origin:"own"})).toBe("MCP oficial");
 expect(officialCatalogLabel({resourceKey:"catalog:plugin:roforge-studio",origin:"own"})).toBe("Plugin oficial");
 expect(officialCatalogLabel({resourceKey:"catalog:skill:built-in",origin:"own"})).toBe("Skill oficial");
 expect(officialCatalogLabel({resourceKey:"catalog:agent:built-in",origin:"own"})).toBe("Agente oficial");
 expect(officialCatalogLabel({resourceKey:"catalog:asset:raw-image",origin:"own"})).toBeUndefined();
});
