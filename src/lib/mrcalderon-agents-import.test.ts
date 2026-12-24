import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {join} from "node:path";
import {expect,it} from "vitest";
import batch from "../../skills/external/curadoria-mrcalderon-20261221.json";
import {getCatalogArchive,getCatalogEntry,getCatalogIndex} from "./catalog";

it("publica sete perfis multiplataforma distintos com licença MIT e arquivos locais",async()=>{
 const profiles=(await getCatalogIndex()).filter(x=>x.category==="Agentes de jogos · Everything Game Dev Code");
 expect(profiles).toHaveLength(7);
 expect(new Set(batch.map(x=>x.sha256)).size).toBe(7);
 const sha=(b:Buffer)=>createHash("sha256").update(b).digest("hex");
 for(const row of batch){
  const item=await getCatalogEntry("agent",row.slug);
  expect(item?.origin).toBe("external");
  expect(item?.sourceUrl).toBe(row.sourceUrl);
  expect(item?.downloadUrl).toContain(row.sourceCommit);
  const base=join("skills/external/roblox-production",row.slug);
  const source=await readFile(join(base,"AGENT.md"));
  const license=await readFile(join(base,"LICENSE.txt"));
  expect(item?.content).toBe(source.toString("utf8"));
  expect(sha(source)).toBe(row.sha256);
  expect(sha(license)).toBe(row.licenseSha256);
  expect((await readFile(join(base,"SOURCE.md"),"utf8"))).toContain(row.sha256);
  const zip=await getCatalogArchive("agent",row.slug);
  expect(zip?.subarray(0,2).toString()).toBe("PK");
  for(const file of ["AGENT.md","LICENSE.txt","SOURCE.md"])expect(zip?.includes(Buffer.from(row.slug+"/"+file))).toBe(true);
 }
},30000);
