import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { expect,it } from "vitest";
import { getCatalogArchive,getCatalogEntry,getCatalogFile } from "./catalog";

const slugs=[
 "rodesigner-roblox-ui-typography","rodesigner-roblox-character-design","pbzona-game-balance"
];
const historical=[
 "pbzona-godot-procedural-generation","pbzona-godot-navigation-ai","pbzona-godot-mobile",
 "pbzona-godot-2d-gameplay","pbzona-godot-3d-gameplay","pbzona-godot-ui"
];

it("serves the MIT skills and their pinned documentation as downloads",async()=>{
 const hashes=new Set<string>();
 for(const slug of slugs){
  const item=await getCatalogEntry("skill",slug);
  expect(item?.origin).toBe("external");
  expect(item?.sourceUrl).toMatch(/\/blob\/[a-f0-9]{40}\//);
  expect(item?.downloadUrl).toContain("file?path=SKILL.md");
  const notice=await getCatalogFile("skill",slug,"SOURCE.md");
  expect(await getCatalogFile("skill",slug,"LICENSE.txt")).toMatchObject({content:expect.stringContaining("MIT License")});
  const source=await getCatalogFile("skill",slug,"SKILL.md");
  expect(source?.content).toBe(item?.content);
  for(const file of item?.files??[]){
   if(file.path==="LICENSE.txt"||file.path==="SOURCE.md")continue;
   const content=await readFile(join("skills/external/roblox-production",slug,file.path));
   const digest=createHash("sha256").update(content).digest("hex");
   expect(notice?.content).toContain(digest);
   if(file.path==="SKILL.md")hashes.add(digest);
  }
  if(slug.startsWith("pbzona-"))expect(item?.files?.some(file=>file.path.startsWith("references/")&&file.downloadable)).toBe(true);
  expect((await getCatalogArchive("skill",slug))?.subarray(0,2).toString()).toBe("PK");
 }
 expect(hashes.size).toBe(slugs.length);
});

it("preserva licença e procedimentos específicos de outra engine sem entregá-los no catálogo",async()=>{
 const hashes=new Set<string>();
 for(const slug of historical){
  expect(await getCatalogEntry("skill",slug)).toBeNull();
  expect(await getCatalogFile("skill",slug,"SKILL.md")).toBeNull();
  expect(await getCatalogArchive("skill",slug)).toBeNull();
  const root=join("skills/external/roblox-production",slug);
  const text=await readFile(join(root,"SKILL.md"));
  const hash=createHash("sha256").update(text).digest("hex");
  expect(await readFile(join(root,"LICENSE.txt"),"utf8")).toContain("MIT License");
  expect(await readFile(join(root,"SOURCE.md"),"utf8")).toContain(hash);
  hashes.add(hash);
 }
 expect(hashes.size).toBe(historical.length);
});
