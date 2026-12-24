import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {join} from "node:path";
import {expect,it} from "vitest";
import {getCatalogArchive,getCatalogEntry} from "./catalog";

it("keeps the FoG profiles distinct and includes their MIT licence in the ZIP",async()=>{
 const profiles=["level-designer","narrative-director","datastore-architect","economy-designer","ui-programmer","ux-designer","technical-artist","luau-gameplay-programmer"];
 const hashes=new Set<string>();
 for(const name of profiles){
  const slug="fog-roblox-"+name;
  const item=await getCatalogEntry("agent",slug);
  expect(item?.origin).toBe("external");
  expect(item?.sourceUrl).toMatch(/\/blob\/[a-f0-9]{40}\//);
  expect(item?.downloadUrl).toMatch(/^https:\/\/raw.githubusercontent.com\//);
  const base=join("skills/external/roblox-production",slug);
  const md=await readFile(join(base,"AGENT.md"));
  const hash=createHash("sha256").update(md).digest("hex");
  hashes.add(hash);
  expect(item?.content).toBe(md.toString("utf8"));
  expect(await readFile(join(base,"SOURCE.md"),"utf8")).toContain(hash);
  expect(await readFile(join(base,"LICENSE.txt"),"utf8")).toContain("MIT License");
  const zip=await getCatalogArchive("agent",slug);
  expect(zip?.subarray(0,2).toString()).toBe("PK");
  for(const file of ["AGENT.md","LICENSE.txt","SOURCE.md"])expect(zip?.includes(Buffer.from(slug+"/"+file))).toBe(true);
 }
 expect(hashes.size).toBe(profiles.length);
},30000);
