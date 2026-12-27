import { describe, expect, it } from "vitest";
import { getCatalogArchive, getCatalogEntry, getCuratedAgentMarkdown } from "./catalog";
import { communityToolDefinitions } from "./server/community-mcp";
describe("Pacote nativo de otimização Roblox", ()=>{
 const skills=["roblox-render-visibility","roblox-geometric-lod","roblox-render-optimization-master"];
 const agents=["roblox-camera-visibility-specialist","roblox-visibility-regression-profiler"];
 it.each(skills)("serve a Skill %s com referências, relatório, cenários e ZIP", async slug=>{
  const item=await getCatalogEntry("skill",slug);
  expect(item?.origin).toBe("own");
  expect(item?.content).toContain("name: "+slug);
  const paths=item?.files?.map(f=>f.path)??[];
  for(const prefix of ["references/","templates/","evals/"])expect(paths.some(x=>x.startsWith(prefix))).toBe(true);
  expect((await getCatalogArchive("skill",slug))?.subarray(0,2).toString("utf8")).toBe("PK");
 });
 it.each(agents)("serve o agente %s como original Roforge", async slug=>{
  const item=await getCatalogEntry("agent",slug);
  expect(item?.origin).toBe("own");
  expect(item?.files?.some(x=>x.path==="AGENT.md")).toBe(true);
  expect(await getCuratedAgentMarkdown(slug)).toContain("name: "+slug);
 });
 it("deixa o servidor calcular o slug de publicação",()=>{
  const upload=communityToolDefinitions.find(x=>x.name==="community_upload");
  expect(upload?.inputSchema.required).toContain("files");
  expect(upload?.inputSchema.required).not.toContain("slug");
 });
});
