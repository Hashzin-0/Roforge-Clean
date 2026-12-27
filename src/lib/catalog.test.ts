import {existsSync as legacyVaultExists} from "node:fs";
import {describe,expect,it} from "vitest";
import {readFile as readOwnManifest, readdir} from "node:fs/promises";
import {getCatalogArchive,getCatalogEntry,getCatalogIndex,getRoforgeApiEndpoints,roforgeApiMatchesEndpoint} from "./catalog";
describe("catálogo Roforge",()=>{
 it("classifica Skills próprias, externas e parceiras",async()=>{
  const items=await getCatalogIndex("skill");
  // Own skills are files from a growing repository catalogue, not a fixed count.
  const directories=await readdir("skills",{withFileTypes:true});
  const ownSlugByDirectory=await Promise.all(directories
   .filter(directory=>directory.isDirectory()&&directory.name!=="external")
   .map(async({name})=>{
    const raw=await readOwnManifest("skills/"+name+"/manifest.json","utf8").catch((error:NodeJS.ErrnoException)=>{
     if(error.code==="ENOENT")return null;
     throw error;
    });
    return raw===null?null:(JSON.parse(raw) as {name:string}).name;
   }));
  const expectedOwn=ownSlugByDirectory.filter((slug):slug is string=>slug!==null).sort();
  expect(expectedOwn).toContain("3d-interactive-ui");
  const own=items.filter(item=>item.origin==="own");
  expect(own.map(item=>item.slug).sort()).toEqual(expectedOwn);
  expect(own.every(item=>item.author==="Roforge"&&item.kind==="skill")).toBe(true);
  expect(items.filter(item=>item.origin==="partner")).toHaveLength(56);
  expect(items.some(item=>item.slug==="deepwork-2-5"&&item.origin==="partner")).toBe(true);
  expect(items.some(item=>item.slug==="rbxui-studio"&&item.origin==="external")).toBe(true);
 });
 it("cataloga três Skills de Vik com créditos, Markdown original e pacote",async()=>{
  for(const slug of ["roblox-ui-design","roblox-sim-ui","roblox-scripting"]){
   const skill=await getCatalogEntry("skill",slug);
   expect(skill?.author).toBe("Vik");
   expect(skill?.authorUrl).toBe("https://discord.com/users/439815122265964549");
   expect(skill?.origin).toBe("external");
   expect(skill?.content).toContain("name: "+slug);
   expect(skill?.files?.map(file=>file.path).sort()).toEqual(["README.md","SKILL.md"]);
   expect(skill?.downloadUrl).toBe("/api/v3/catalog/skill/"+slug+"/file?path=SKILL.md");
   expect(skill?.note).toContain("licença não verificadas");
   expect((await getCatalogArchive("skill",slug))?.readUInt32LE(0)).toBe(0x04034b50);
  }
  expect((await getCatalogEntry("skill","roblox-ui-design"))?.content).toContain("ropilot_search");
  expect((await getCatalogEntry("skill","roblox-sim-ui"))?.content).toContain("Check-UI");
  expect((await getCatalogEntry("skill","roblox-scripting"))?.content).toContain("OnServerEvent");
 });
 it("separa os três agentes externos de LihFolk das Skills",async()=>{
  const items=await getCatalogIndex("agent");
  const lihfolk=items.filter(item=>item.tags.includes("lihfolk"));
  expect(lihfolk).toHaveLength(3);
  expect(lihfolk.every(item=>item.origin==="external")).toBe(true);
 });
 it("lista APIs existentes e a referência oficial externa",async()=>{
  const items=await getCatalogIndex("api");
  expect(items.filter(item=>item.origin==="own").map(item=>item.slug)).toEqual(["roforge"]);
  expect(items.find(item=>item.slug==="roforge")?.endpoint).toBeUndefined();
  expect(items.some(item=>item.slug==="directives-list")).toBe(false);
  expect((await getCatalogEntry("api","directives-list"))?.endpoint).toBe("/api/v3/directives");
  await expect(roforgeApiMatchesEndpoint("/api/v3/directives/{slug}")).resolves.toBe(true);
  await expect(roforgeApiMatchesEndpoint("inexistente-no-catalogo-solsticio")).resolves.toBe(false);
  expect(items.some(item=>item.slug==="roblox-open-cloud"&&item.origin==="external")).toBe(true);
 });

 it("cobre todas as rotas HTTP efetivamente implementadas no catálogo de APIs",async()=>{
  const own=await getRoforgeApiEndpoints();
  const versions = ["/api/v0", "/api/v0.5", "/api/v1", "/api/v2", "/api/v2.2", "/api/v2.5", "/api/v2.7", "/api/v3", "/api/v3.5", "/api/mcp"];
  expect(own.every(item=>versions.some(version=>item.endpoint?.startsWith(version)))).toBe(true);
  expect(own.some(item=>item.endpoint?.startsWith("/api/v1.5")||item.endpoint?.startsWith("/api/catalog/"))).toBe(false);
  expect(new Set(own.map(item=>item.method+" "+item.endpoint)).size).toBe(own.length);
  for(const required of ["/api/v0/health","/api/v0.5/docs","/api/v1/community/profiles/me","/api/v2/ui/create","/api/v2/ui/operations","/api/v2.2/ui/create","/api/v2.2/ui/operations","/api/v2.5/game-editor","/api/v2.7/generate-3d","/api/v3/vaults","/api/v3.5/assets"]){
    expect(own.some(item=>item.endpoint===required)).toBe(true);
  }
  expect(own.every(item=>["GET","POST","PUT","PATCH","DELETE"].includes(item.method??""))).toBe(true);
  expect(own.filter(item=>!item.slug.startsWith("openapi-")).every(item=>item.endpoint==="/api/mcp" ? item.content?.includes("Bearer opcional") : ["wishlist-status","wishlist-add","wishlist-remove","resource-release"].includes(item.slug) ? item.content?.includes("JWT Supabase") : item.endpoint?.includes("/community/") ? item.content?.includes("JWT Supabase")||item.content?.includes("leitura pública") : item.content?.includes("pública e anônima"))).toBe(true);
  expect(own.filter(item=>item.slug.startsWith("wishlist-")).every(item=>item.content?.includes("JWT Supabase"))).toBe(true);
  expect(own.length).toBeGreaterThan(280);
  expect(new Set(own.map(item=>item.category)).size).toBeGreaterThan(10);
  expect(own.find(item=>item.slug==="resource-release")?.content).toContain("JWT Supabase");
  expect(own.some(item=>item.content?.includes("Exige Bearer"))).toBe(false);
 });
 it("registra apenas o MCP stateless implementado com endpoint e documentação",async()=>{
  const items=await getCatalogIndex("mcp");
  expect(items).toHaveLength(1);
  expect(items[0].slug).toBe("roforge-serverless");
  expect(items[0].sourceUrl).toContain("docs/mcp-serverless.md");
  expect(items[0].note).toContain("somente após hospedagem autorizada");
 });
 it("expõe pacote, download e perfil do autor nas Skills",async()=>{
  const own=await getCatalogEntry("skill","3d-interactive-ui");
  expect(own?.downloadUrl).toContain("/api/v3/catalog/skill/3d-interactive-ui/file");
  expect(own?.files?.some(file=>file.path==="references/container-selection.md")).toBe(true);
  expect(own?.files?.some(file=>file.path==="evals/cases.json")).toBe(true);
  const partner=await getCatalogEntry("skill","deepwork-2-5");
  expect(partner?.authorUrl).toBe("https://discord.com/users/1554985376731500676");
  const anime=await getCatalogEntry("skill","anime-td-maps");
   expect(anime?.author).toBe("Kim");
   expect(anime?.authorUrl).toBe("https://discord.com/users/1102529638443528202");
   expect(anime?.origin).toBe("external");
   const external=await getCatalogEntry("skill","lihfolk-ui");
  expect(external?.authorUrl).toBe("https://github.com/lihfolk-cy");
  expect(external?.downloadUrl).toContain("raw.githubusercontent.com");
 });
 it("exibe somente comandos de instalação atribuídos a fontes reais",async()=>{
  const rbx=await getCatalogEntry("skill","rbxui-studio");
  expect(rbx?.installCommands).toHaveLength(2);
  expect(rbx?.installCommands?.[0].command).toContain("npm install");
  expect(rbx?.installCommands?.[1].command).toContain("claude mcp add");
  const lihSkill=await getCatalogEntry("skill","lihfolk-ui");
  const lihAgent=await getCatalogEntry("agent","council-chair");
  expect(lihSkill?.installCommands?.[0].command).toContain("/plugin install lihfolk@lihfolk");
  expect(lihAgent?.installCommands?.[0].environment).toContain("Claude Code");
  expect(lihAgent?.installCommands?.[0].sourceUrl).toContain("43ba05db");
  const own=await getCatalogEntry("skill","3d-interactive-ui");
  expect(own?.installCommands).toBeUndefined();
  const partner=await getCatalogEntry("skill","deepwork-2-5");
  expect(partner?.installCommands).toBeUndefined();
 });
 it("gera o pacote ZIP completo apenas quando há arquivos adicionais",async()=>{
  const archive=await getCatalogArchive("skill","3d-interactive-ui");
  expect(archive?.readUInt32LE(0)).toBe(0x04034b50);
  expect(await getCatalogArchive("agent","council-chair")).toBeNull();
 });
 it("publica curadoria somente para Skills próprias, sem inventar resultados",async()=>{
  const own=await getCatalogEntry("skill","3d-interactive-ui");
  expect(own?.references?.some(ref=>ref.id==="R23")).toBe(true);
  expect(own?.references?.some(ref=>ref.id==="R21")).toBe(false);
  expect(own?.showcaseResults).toEqual([]);
  expect(own?.files?.some(file=>file.path==="references/curated-references.json")).toBe(true);
  expect((await getCatalogEntry("skill","kardec-installer"))?.references).toEqual([]);
  expect((await getCatalogEntry("skill","lihfolk-ui"))?.references).toBeUndefined();
 });
 it("mantém slugs únicos dentro de cada tipo",async()=>{
  const all=await Promise.all((["skill","agent","mcp","api"] as const).map(kind=>getCatalogIndex(kind)));
  for(const items of all)expect(new Set(items.map(item=>item.slug)).size).toBe(items.length);
 });
});
it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("entrega os documentos originais do lote Roblox Tools no catálogo e no Doom", async()=>{
 const {readFile}=await import("node:fs/promises");
 for(const kind of ["skill","agent"] as const){
  const items=(await getCatalogIndex(kind)).filter(item=>item.slug.startsWith(kind==="skill"?"brain-":"sypho-"));
  expect(items.length).toBe(kind==="skill"?21:7);
  for(const item of items){
   const name=kind==="skill"?"SKILL.md":item.slug.slice(6)+".md";
   const original=await readFile("vaults/doom/content/20 Roblox Tools/"+item.slug+"/"+name,"utf8");
   expect(original.length).toBeGreaterThan(500);
   if(kind==="skill"){
    expect((await getCatalogEntry(kind,item.slug))?.content).toBe(original);
    expect((await getCatalogArchive(kind,item.slug))?.length).toBeGreaterThan(500);
   }else expect(await readFile("public"+item.downloadUrl,"utf8")).toBe(original);
  }
 }
});

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("mantém os agentes de jogos idênticos no catálogo e no Doom",async()=>{
 const {readFile}=await import("node:fs/promises");
 const agents=(await getCatalogIndex("agent")).filter(item=>item.slug.startsWith("agency-"));
 expect(agents).toHaveLength(21);
 expect(agents.filter(item=>item.tags.includes("roblox"))).toHaveLength(3);
 for(const item of agents){
  const content=await readFile("public"+item.downloadUrl,"utf8");
  expect(content.length).toBeGreaterThan(1500);
  expect(await readFile("vaults/doom/content/23 Agency Agents/"+item.downloadUrl?.split("/").pop(),"utf8")).toBe(content);
 }
});

it("publica as Skills de AshExplained com os arquivos originais e a licença MIT",async()=>{
 const skills=(await getCatalogIndex("skill")).filter(item=>item.slug.startsWith("ash-"));
 expect(skills.length).toBeGreaterThanOrEqual(36);
 const {readFile}=await import("node:fs/promises");
 for(const item of skills){
  const path="skills/external/ash/"+item.slug;
  expect((await readFile(path+"/SKILL.md","utf8")).length).toBeGreaterThan(500);
  expect(await readFile(path+"/LICENSE.txt","utf8")).toContain("MIT License");
  expect(item.downloadUrl).toContain(item.slug);
 }
 const pack=await getCatalogArchive("skill","ash-roblox-triage");
 expect(pack?.includes("BUILD-BRIEF.md")).toBe(true);
 expect(pack?.includes("LICENSE.txt")).toBe(true);
});
