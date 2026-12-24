import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { expect,it } from "vitest";
import { getCatalogArchive,getCatalogEntry,getCatalogFile } from "./catalog";

const slugs=[
 "emilian-roblox-device-testing",
 "emilian-roblox-docs",
 "emilian-roblox-performance-profiling",
 "emilian-roblox-scene-analysis",
 "emilian-roblox-unit-testing",
 "emilian-roblox-asset-library",
 "emilian-roblox-playtesting",
 "emilian-roblox-prototyping",
 "emilian-roblox-release-readiness"
];

it("serves the Roblox verification skills with sources, references and notices",async()=>{
 const hashes=new Set<string>();
 for(const slug of slugs){
  const item=await getCatalogEntry("skill",slug);
  expect(item?.origin).toBe("external");
  expect(item?.sourceUrl).toMatch(/\/blob\/[a-f0-9]{40}\//);
  expect(item?.downloadUrl).toContain("file?path=SKILL.md");
  const notice=await getCatalogFile("skill",slug,"SOURCE.md");
  expect(await getCatalogFile("skill",slug,"LICENSE.txt")).toMatchObject({content:expect.stringContaining("MIT License")});
  expect(await getCatalogFile("skill",slug,"THIRD_PARTY_NOTICES.md")).toMatchObject({content:expect.stringContaining("Third-party notices")});
  const source=await getCatalogFile("skill",slug,"SKILL.md");
  expect(source?.content).toBe(item?.content);
  for(const file of item?.files??[]){
   if(file.path!=="SKILL.md"&&!file.path.startsWith("references/")&&file.path!=="agents/openai.yaml")continue;
   const content=await readFile(join("skills/external/roblox-production",slug,file.path));
   const digest=createHash("sha256").update(content).digest("hex");
   expect(notice?.content).toContain(digest);
   if(file.path==="SKILL.md")hashes.add(digest);
  }
  expect(item?.files?.some(file=>file.path.startsWith("references/")&&file.downloadable)).toBe(true);
  expect((await getCatalogArchive("skill",slug))?.subarray(0,2).toString()).toBe("PK");
 }
 expect(hashes.size).toBe(slugs.length);
});
