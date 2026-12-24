import {createHash} from "node:crypto";
import {expect,it} from "vitest";
import batch from "../../skills/external/curadoria-el4cteo-20261221.json";
import {getCatalogArchive,getCatalogEntry,getCatalogFile,getCatalogIndex} from "./catalog";

it("publica as cinco skills Roblox de EL4CTEO com licença e origem fixas",async()=>{
 const listed=(await getCatalogIndex()).filter(x=>x.category==="Especialidades Roblox · EL4CTEO");
 expect(listed).toHaveLength(5);
 expect(new Set(batch.map(x=>x.files["SKILL.md"])).size).toBe(5);
 for(const record of batch){
  const item=await getCatalogEntry("skill",record.slug);
  expect(item?.origin).toBe("external");
  expect(item?.sourceUrl).toBe(record.sourceUrl);
  expect(record.sourceUrl).toContain(record.sourceCommit);
  expect(item?.downloadUrl).toContain("file?path=SKILL.md");
  for(const [path,hash] of Object.entries(record.files)){
   const file=await getCatalogFile("skill",record.slug,path);
   expect(file?.content).toBeDefined();
   expect(createHash("sha256").update(file!.content).digest("hex")).toBe(hash);
  }
  const license=await getCatalogFile("skill",record.slug,"LICENSE.txt");
  expect(license?.content).toContain("Copyright (c) 2026 EL4CTEO");
  const archive=await getCatalogArchive("skill",record.slug);
  expect(archive?.subarray(0,2).toString()).toBe("PK");
 }
},30000);
