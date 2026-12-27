import {z} from "zod";
import { apiNamespaceEntries } from "./api-catalog-entries";
import {loadOpenApiCatalogEntries} from "./openapi-catalog";
import type {Availability} from "./resource-lifecycle";
import {releaseOverrides} from "./server/resource-lifecycle";
import { cache } from "react";
import { lstat, readFile, readdir, stat } from "node:fs/promises";
import { basename, dirname, extname, join, relative, resolve, sep } from "node:path";
import {createZipArchive} from "./zip-archive";
import {loadSkillCuration,type CuratedSkillReference,type SkillShowcaseResult} from "./skill-curation";
type Manifest = { name:string; displayName:string; description?:string; entrypoint?:string; license?:string; tags?:string[]; upstream?:{author?:string;repository?:string;skill?:string;redistributionStatus?:string;referenceCommit?:string}; skills?:Array<{id:string;name:string;category:string;path:string}>; catalog?:{directSkills?:string[];adjacentSkills?:string[];agents?:string[]} };
export type CatalogKind = "skill"|"agent"|"mcp"|"api";
export type CatalogOrigin = "own"|"external"|"partner";
export type CatalogFile = {path:string;url?:string;size:number;downloadable:boolean};
export type CatalogInstallCommand = {label:string;command:string;environment:string;sourceUrl:string};
export type CatalogItem = {slug:string;title:string;description:string;category:string;author:string;authorUrl?:string;origin:CatalogOrigin;kind:CatalogKind;tags:string[];sourceUrl?:string;sourceLabel:string;downloadUrl?:string;packageUrl?:string;files?:CatalogFile[];references?:CuratedSkillReference[];showcaseResults?:SkillShowcaseResult[];installCommands?:CatalogInstallCommand[];note?:string;availability?:Availability;method?:"GET"|"POST"|"PATCH"|"PUT"|"DELETE";endpoint?:string;content?:string};
type CatalogRecord = CatalogItem & {contentPath?:string;packageRoot?:string;entrypointPath?:string};
const ROOT=process.cwd(), SKILLS_ROOT=join(ROOT,"skills");
const REPOSITORY="https://github.com/Hashzin-0/Roforge-Clean";
const OPEN_CLOUD_DOCS="https://create.roblox.com/docs/pt-br/cloud";
const RBXUI_INSTALL_SOURCE="https://github.com/MarkRuiz00/RbxUiStudio/blob/main/README.md#quick-start";
const LIHFOLK_INSTALL_SOURCE="https://github.com/lihfolk-cy/v2-vault/blob/43ba05dbad93e9ff4e4b06633d10260ca59f0602/README.md#install";
const RBXUI_INSTALL_COMMANDS:CatalogInstallCommand[]=[
 {label:"Instalar e iniciar o editor RbxUI Studio",environment:"Terminal · Node.js 20+",command:"git clone https://github.com/MarkRuiz00/RbxUiStudio.git\ncd RbxUiStudio/tool\nnpm install\nnpm start",sourceUrl:RBXUI_INSTALL_SOURCE},
 {label:"Instalar a Skill e registrar o MCP",environment:"Claude Code",command:"git clone https://github.com/MarkRuiz00/RbxUiStudio.git ~/.claude/skills/rbxui-studio\nclaude mcp add -s user rbxui -- node ~/.claude/skills/rbxui-studio/tool/studio/mcp.mjs",sourceUrl:RBXUI_INSTALL_SOURCE}
];
const LIHFOLK_INSTALL_COMMANDS:CatalogInstallCommand[]=[
 {label:"Instalar o plugin LihFolk",environment:"Claude Code · terminal de comandos do Claude",command:"/plugin marketplace add lihfolk-cy/v2-vault\n/plugin install lihfolk@lihfolk",sourceUrl:LIHFOLK_INSTALL_SOURCE}
];
async function readJson<T>(path:string):Promise<T>{return JSON.parse(await readFile(path,"utf8")) as T;}
function summaryFromMarkdown(markdown:string,fallback:string):string{
 const body=markdown.replace(/^---\r?\n[\s\S]*?\r?\n---\s*/,"");
 for(const raw of body.split(/\r?\n/)){const line=raw.trim();if(!line||line.startsWith("#")||line.startsWith(String.fromCharCode(96).repeat(3))||line.startsWith("|")||/^[-*>]/.test(line))continue;
 const clean=line.replace(/\[([^\]]+)\]\([^)]+\)/g,"$1").replace(/[*_]/g,"").split(String.fromCharCode(96)).join("").replace(/\s+/g," ").trim();
 if(clean.length>=35)return clean.length>220?clean.slice(0,217)+"...":clean;}
 return fallback;
}
export const ROFORGE_API_SLUG="roforge";
const roforgeApi:CatalogItem={
 slug:ROFORGE_API_SLUG,title:"Roforge API",
 description:"Uma API HTTP com os contratos, versões e endpoints oficiais do Roforge.",
 category:"Plataforma Roforge",author:"Roforge",origin:"own",kind:"api",
 tags:["HTTP","REST","OpenAPI"],sourceUrl:"/api/v0.5/docs/openapi",sourceLabel:"Contrato OpenAPI",
};
const apiEntries:CatalogItem[]=[...apiNamespaceEntries,

 {"slug":"directives-list","title":"Listar diretrizes","description":"Consulta diretrizes versionadas por origem, escopo e texto.","category":"Diretrizes","author":"Roforge","origin":"own","kind":"api","tags":["diretrizes","governança"],"method":"GET","endpoint":"/api/v3/directives","sourceUrl":"https://github.com/Hashzin-0/Roforge/blob/main/docs/api/v3.yaml","sourceLabel":"Ver contrato OpenAPI","content":"## Contrato\n\n**Método:** GET\n\n**Rota:** `/api/v3/directives`\n\n**Autenticação:** pública e anônima; sujeito a validação de entrada e limites de requisição.\n\nQuery opcional: `origin` (`own`, `external`, `partner`), `scope` (`geral`, `projeto`) e `q` (até 80 caracteres). Retorna `data[]` com proveniência, autoria e download e `meta.count` / `meta.catalogStatus`. Respostas: 200, 400, 429."},
 {"slug":"directive-detail","title":"Consultar diretriz","description":"Retorna o texto completo de uma diretriz e sua proveniência.","category":"Diretrizes","author":"Roforge","origin":"own","kind":"api","tags":["diretrizes","texto"],"method":"GET","endpoint":"/api/v3/directives/{slug}","sourceUrl":"https://github.com/Hashzin-0/Roforge/blob/main/docs/api/v3.yaml","sourceLabel":"Ver contrato OpenAPI","content":"## Contrato\n\n**Método:** GET\n\n**Rota:** `/api/v3/directives/{slug}`\n\n**Autenticação:** pública e anônima; sujeito a validação de entrada e limites de requisição.\n\nParâmetro `slug`: letras minúsculas, números e hífens. Retorna `data` com conteúdo e metadados. Respostas: 200, 400 (slug inválido), 404, 429."},
 {"slug":"components-list","title":"Listar componentes","description":"Lista o subconjunto curado de classes Roblox do registry.","category":"Registry Roblox","author":"Roforge","origin":"own","kind":"api","tags":["registry","roblox"],"method":"GET","endpoint":"/api/v2/components","sourceUrl":"https://github.com/Hashzin-0/Roforge/blob/main/docs/api/v3.yaml","sourceLabel":"Ver contrato OpenAPI","content":"## Contrato\n\n**Método:** GET\n\n**Rota:** `/api/v2/components`\n\n**Autenticação:** pública e anônima; sujeito a validação de entrada e limites de requisição.\n\nFiltros `q` (até 80 caracteres) e `category` (até 40 caracteres, categoria cadastrada). Retorna `data[]` e `meta` com contagem e status `initial-curated-subset`. Não representa todas as classes do Roblox. Respostas: 200, 400, 429."},
 {"slug":"component-detail","title":"Consultar componente","description":"Consulta uma classe Roblox existente no registry parcial.","category":"Registry Roblox","author":"Roforge","origin":"own","kind":"api","tags":["registry","roblox"],"method":"GET","endpoint":"/api/v2/components/{className}","sourceUrl":"https://github.com/Hashzin-0/Roforge/blob/main/docs/api/v3.yaml","sourceLabel":"Ver contrato OpenAPI","content":"## Contrato\n\n**Método:** GET\n\n**Rota:** `/api/v2/components/{className}`\n\n**Autenticação:** pública e anônima; sujeito a validação de entrada e limites de requisição.\n\nParâmetro `className` com identificador de classe válido. Retorna `data` ou 404 quando ausente no subconjunto. Respostas: 200, 400, 404, 429."},
 {"slug":"ui-validate","title":"Validar documento UI","description":"Valida documentos UI de schema 1.0 e propriedades tipadas.","category":"Documentos UI","author":"Roforge","origin":"own","kind":"api","tags":["validation","ui-document"],"method":"POST","endpoint":"/api/v2/ui/validate","sourceUrl":"https://github.com/Hashzin-0/Roforge/blob/main/docs/api/v3.yaml","sourceLabel":"Ver contrato OpenAPI","content":"## Contrato\n\n**Método:** POST\n\n**Rota:** `/api/v2/ui/validate`\n\n**Autenticação:** pública e anônima; sujeito a validação de entrada e limites de requisição.\n\nBody JSON: `UiDocument` diretamente (`schemaVersion`, `name`, `root` e campos opcionais). Retorna `{valid:true,data}` ou erros de validação. Imagens anexadas sem inspeção são rejeitadas. Limite do body: 8 MB. Respostas: 200, 400, 413, 415, 429."},
 {"slug":"capability-platforms","title":"Listar adaptadores de plataforma","description":"Lista os adaptadores de IDE permitidos para capacidades.","category":"Capacidades","author":"Roforge","origin":"own","kind":"api","tags":["platforms","adapters"],"method":"GET","endpoint":"/api/v3/capabilities/platforms","sourceUrl":"https://github.com/Hashzin-0/Roforge/blob/main/docs/api/v0.yaml","sourceLabel":"Ver contrato OpenAPI","content":"## Contrato\n\n**Método:** GET\n\n**Rota:** `/api/v3/capabilities/platforms`\n\n**Autenticação:** pública e anônima; sujeito a validação de entrada e limites de requisição.\n\nRetorna `platforms[]` com `id`, `label`, `docsUrl`, `verifiedOn`, tipos suportados e destinos previstos. Os adaptadores permitidos são Codex, Claude Code, VS Code Copilot, Gemini CLI e OpenCode; a resposta não realiza instalação. Respostas: 200, 429."},
 {"slug":"capability-audit","title":"Auditar pacote de capacidade","description":"Executa auditoria estática e cobertura antivírus, com remediação conservadora opcional.","category":"Segurança e capacidades","author":"Roforge","origin":"own","kind":"api","tags":["audit","antivirus","security"],"method":"POST","endpoint":"/api/v3/capabilities/audit","sourceUrl":"https://github.com/Hashzin-0/Roforge/blob/main/docs/api/v0.yaml","sourceLabel":"Ver contrato OpenAPI","content":"## Contrato\n\n**Método:** POST\n\n**Rota:** `/api/v3/capabilities/audit`\n\n**Autenticação:** pública e anônima; sujeito a validação de entrada e limites de requisição.\n\nBody JSON: `{ \"files\": [{\"path\":\"SKILL.md\",\"content\":\"...\"}], \"fix\": false }`. Até 80 arquivos. Para binários, `encoding: \"base64\"` e `mediaType` são admitidos para identificação e bloqueio, sem execução nem extração. Query `fix=true|false` prevalece sobre o campo do body: remedia somente conteúdo textual permitido e realiza nova auditoria. Resultados e cobertura não garantem ausência de malware. Limite: 8 MB. Respostas: 200, 400, 413, 415, 429."},
 {"slug":"capability-convert","title":"Converter pacote de capacidade","description":"Audita e adapta arquivos textuais para uma IDE selecionada.","category":"Capacidades","author":"Roforge","origin":"own","kind":"api","tags":["convert","adapters"],"method":"POST","endpoint":"/api/v3/capabilities/convert","sourceUrl":"https://github.com/Hashzin-0/Roforge/blob/main/docs/api/v0.yaml","sourceLabel":"Ver contrato OpenAPI","content":"## Contrato\n\n**Método:** POST\n\n**Rota:** `/api/v3/capabilities/convert`\n\n**Autenticação:** pública e anônima; sujeito a validação de entrada e limites de requisição.\n\nBody JSON: `files[]`, `name`, `description`, `artifactType` (`skill`, `agent`, `plugin`), `targetPlatform` (`codex`, `claude-code`, `vscode-copilot`, `gemini-cli`, `opencode`), `scope` (`project` ou `user`) e aprovações opcionais `approveReviewFindings`/`approveMetadataLoss`. Conversão não instala arquivos no dispositivo. Respostas: 200, 400, 409, 413, 415, 422, 429."},
 {"slug":"capability-install","title":"Preparar instalação de capacidade","description":"Audita e prepara pacote de instalação, sem gravar arquivos no dispositivo.","category":"Capacidades","author":"Roforge","origin":"own","kind":"api","tags":["install","audit"],"method":"POST","endpoint":"/api/v3/capabilities/install","sourceUrl":"https://github.com/Hashzin-0/Roforge/blob/main/docs/api/v0.yaml","sourceLabel":"Ver contrato OpenAPI","content":"## Contrato\n\n**Método:** POST\n\n**Rota:** `/api/v3/capabilities/install`\n\n**Autenticação:** pública e anônima; sujeito a validação de entrada e limites de requisição.\n\nBody JSON: `files[]` e campos opcionais `name`, `description`, `artifactType`, `ide`, `scope`, `approveReviewFindings`, `approveMetadataLoss`. Sem `ide`, mantém arquivos textuais originais auditados; com `ide`, converte para pacote nativo. **Não executa instalação nem grava no filesystem do usuário.** Respostas: 200, 400, 409, 413, 415, 422, 429."},
 {"slug":"catalog-archive","title":"Baixar pacote ZIP do catálogo","description":"Gera ZIP completo de Skill ou Agent disponível no catálogo.","category":"Downloads do catálogo","author":"Roforge","origin":"own","kind":"api","tags":["catalog","zip","download"],"method":"GET","endpoint":"/api/v3/catalog/{kind}/{slug}/archive","sourceUrl":"https://github.com/Hashzin-0/Roforge/blob/main/docs/api/v3.yaml","sourceLabel":"Ver contrato OpenAPI","content":"## Contrato\n\n**Método:** GET\n\n**Rota:** `/api/v3/catalog/{kind}/{slug}/archive`\n\n**Autenticação:** pública e anônima; sujeito a validação de entrada e limites de requisição.\n\nParâmetros: `kind` (`skill` ou `agent`) e `slug` válido. Devolve `application/zip` e arquivo `<slug>.zip` somente quando o pacote completo está disponível. Respostas: 200, 404, 413, 429, 500."},
 {"slug":"catalog-directive-file","title":"Baixar diretriz Markdown","description":"Baixa conteúdo Markdown de uma diretriz cadastrada.","category":"Downloads do catálogo","author":"Roforge","origin":"own","kind":"api","tags":["diretriz","download"],"method":"GET","endpoint":"/api/v3/catalog/diretriz/{slug}/file","sourceUrl":"https://github.com/Hashzin-0/Roforge/blob/main/docs/api/v3.yaml","sourceLabel":"Ver contrato OpenAPI","content":"## Contrato\n\n**Método:** GET\n\n**Rota:** `/api/v3/catalog/diretriz/{slug}/file`\n\n**Autenticação:** pública e anônima; sujeito a validação de entrada e limites de requisição.\n\nDevolve `text/markdown`, attachment `<slug>.md`. Respostas: 200, 404, 429."},
 {"slug":"catalog-skill-file","title":"Baixar arquivo de Skill","description":"Baixa um arquivo textual permitido de uma Skill cadastrada.","category":"Downloads do catálogo","author":"Roforge","origin":"own","kind":"api","tags":["skill","download"],"method":"GET","endpoint":"/api/v3/catalog/skill/{slug}/file","sourceUrl":"https://github.com/Hashzin-0/Roforge/blob/main/docs/api/v3.yaml","sourceLabel":"Ver contrato OpenAPI","content":"## Contrato\n\n**Método:** GET\n\n**Rota:** `/api/v3/catalog/skill/{slug}/file`\n\n**Autenticação:** pública e anônima; sujeito a validação de entrada e limites de requisição.\n\nQuery `path` opcional (padrão `SKILL.md`, máximo 300 caracteres). Caminhos são validados e confinados à pasta da Skill. Respostas: 200, 404, 429."},
 {"slug":"catalog-skill-references","title":"Consultar referências de Skill","description":"Lista referências de estudo curadas de uma Skill própria.","category":"Curadoria","author":"Roforge","origin":"own","kind":"api","tags":["skill","references"],"method":"GET","endpoint":"/api/v3/catalog/skill/{slug}/references","sourceUrl":"https://github.com/Hashzin-0/Roforge/blob/main/docs/api/v3.yaml","sourceLabel":"Ver contrato OpenAPI","content":"## Contrato\n\n**Método:** GET\n\n**Rota:** `/api/v3/catalog/skill/{slug}/references`\n\n**Autenticação:** pública e anônima; sujeito a validação de entrada e limites de requisição.\n\nSomente Skills próprias. Retorna `{data: [...], meta: {count, usage:\"external-study-only\"}}`. Referências de estudo não são executadas. Respostas: 200, 404, 429."},
 {"slug":"catalog-skill-showcase","title":"Consultar demonstrações de Skill","description":"Lista demonstrações verificadas vinculadas a uma Skill própria.","category":"Curadoria","author":"Roforge","origin":"own","kind":"api","tags":["skill","showcase"],"method":"GET","endpoint":"/api/v3/catalog/skill/{slug}/showcase","sourceUrl":"https://github.com/Hashzin-0/Roforge/blob/main/docs/api/v3.yaml","sourceLabel":"Ver contrato OpenAPI","content":"## Contrato\n\n**Método:** GET\n\n**Rota:** `/api/v3/catalog/skill/{slug}/showcase`\n\n**Autenticação:** pública e anônima; sujeito a validação de entrada e limites de requisição.\n\nSomente Skills próprias. Retorna `{data: [...], meta: {count}}`; lista vazia significa que não existem demonstrações publicadas. Respostas: 200, 404, 429."},
{slug:"roblox-open-cloud",title:"Roblox Open Cloud",description:"APIs REST oficiais para automatizar recursos Roblox, incluindo experiências, servidores, Data Stores, Memory Stores, usuários, inventário e publicação de assets.",category:"Plataforma Roblox",author:"Roblox",origin:"external",kind:"api",tags:["roblox","open-cloud","rest","oauth","api-key"],sourceUrl:OPEN_CLOUD_DOCS,sourceLabel:"Documentação oficial",note:"Referência externa catalogada. Não significa que o Roforge já esteja autenticado ou integrado a esses endpoints.",content:"## Visão geral\n\nO Roblox Open Cloud expõe APIs REST para automação de recursos da plataforma. A documentação oficial organiza os endpoints por recurso e domínio.\n\n## Autenticação\n\nA documentação recomenda usar API Keys ou OAuth 2.0 sempre que disponíveis. Credenciais devem permanecer no servidor e receber apenas os escopos necessários.\n\n## Situação no Roforge\n\nEsta entrada é uma referência externa. Nenhuma integração Open Cloud está declarada como implementada neste projeto."}
];
async function loadCatalogRecords():Promise<CatalogRecord[]>{
 const records:CatalogRecord[]=[];
 const tools=await readJson<Array<Pick<CatalogItem,"slug"|"title"|"description"|"author"|"authorUrl"|"sourceUrl"|"note"> & {kind:"agent"|"skill"}>>(join(SKILLS_ROOT,"external","roblox-tools.json"));
 const ash=await readJson<typeof tools>(join(SKILLS_ROOT,"external","ash.json"));
 for(const tool of [...tools,...ash]){
  const skill=tool.kind==="skill";
  const root=join(SKILLS_ROOT,"external",tool.slug.startsWith("ash-")?"ash":"brain",tool.slug);
  records.push({...tool,origin:"external",category:skill?"Desenvolvimento Roblox":"Agentes de desenvolvimento",
   tags:["roblox",tool.kind,tool.author],sourceLabel:"Ver original no GitHub",
   ...(skill?{packageRoot:root,contentPath:join(root,"SKILL.md"),entrypointPath:"SKILL.md"}:
    {downloadUrl:"/agents/sypho/"+tool.slug+"/"+tool.slug.slice("sypho-".length)+".md"})});
 }
 const productionRoot=join(SKILLS_ROOT,"external","roblox-production");
 const githubUrl=z.string().url().refine(value=>value.startsWith("https://github.com/"));
 const productionEntries=z.array(z.object({
  slug:z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),kind:z.enum(["skill","agent"]),
  title:z.string().min(1),description:z.string().min(1),tags:z.array(z.string()),
  author:z.string().min(1),authorUrl:githubUrl,sourceUrl:githubUrl,
  license:z.enum(["MIT","Apache-2.0","CC-BY-3.0","CC-BY-4.0"]).default("MIT"),curatedMarkdown:z.boolean().optional(),category:z.string().min(1).default("Produção Roblox")
 }).strict()).parse(await readJson<unknown>(productionRoot+".json"));
 for(const {license,curatedMarkdown,...tool} of productionEntries){
  const packageRoot=join(productionRoot,tool.slug);
  const entrypointPath=tool.kind==="skill"?"SKILL.md":"AGENT.md";
  const originalDownload=tool.sourceUrl.replace("https://github.com/","https://raw.githubusercontent.com/").replace("/blob/","/");
  records.push({...tool,origin:"external",sourceLabel:"Ver definição original",
   contentPath:join(packageRoot,entrypointPath),packageRoot,entrypointPath,
   ...(tool.kind==="agent"?{downloadUrl:curatedMarkdown?agentMarkdownUrl(tool.slug):originalDownload}:{}),
   note:"Licença "+license+" original incluída no pacote. Material externo: revisar dependências e permissões antes de usar."});
 }
 const gameAgents=await readJson<Array<Pick<CatalogItem,"slug"|"title"|"description"|"sourceUrl"|"tags">>>(join(SKILLS_ROOT,"external","agency-games.json"));
 for(const agent of gameAgents){
  const fileName=agent.slug.slice("agency-".length)+".md";
  records.push({...agent,kind:"agent",origin:"external",category:"Desenvolvimento de jogos",
   author:"AgentLand Contributors",authorUrl:"https://github.com/msitarzewski/agency-agents",
   sourceLabel:"Ver agente original",downloadUrl:"/agents/agency/"+fileName,
   contentPath:join(ROOT,"public","agents","agency",fileName),
   note:"MIT © 2025 AgentLand Contributors · Licença em /agents/agency/LICENSE.txt. Revise as instruções antes de instalar."});
 }
 const ownAgentRoot=join(SKILLS_ROOT,"agents-native");
 const ownAgents=z.array(z.object({
  name:z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),displayName:z.string().min(1),
  description:z.string().min(1),entrypoint:z.literal("AGENT.md"),version:z.string(),tags:z.array(z.string()),
 }).strict()).parse(await readJson<unknown>(join(ownAgentRoot,"visibility.json")));
 for(const agent of ownAgents){
  const packageRoot=join(ownAgentRoot,agent.name);
  records.push({slug:agent.name,title:agent.displayName,description:agent.description,kind:"agent",origin:"own",
   category:"Otimização de render Roblox",author:"Roforge",authorUrl:"https://github.com/Hashzin-0",tags:agent.tags,
   sourceLabel:"Ver pacote do agente",sourceUrl:REPOSITORY+"/tree/main/skills/agents-native/"+agent.name,
   packageUrl:REPOSITORY+"/tree/main/skills/agents-native/"+agent.name,downloadUrl:agentMarkdownUrl(agent.name),
   contentPath:join(packageRoot,agent.entrypoint),packageRoot,entrypointPath:agent.entrypoint});
 }
 const directories=await readdir(SKILLS_ROOT,{withFileTypes:true});
 for(const directory of directories){if(!directory.isDirectory()||directory.name==="external"||directory.name==="agents-native")continue;try{
  const root=join(SKILLS_ROOT,directory.name),manifest=await readJson<Manifest>(join(root,"manifest.json")),contentPath=join(root,manifest.entrypoint??"SKILL.md");
  let markdown="";try{markdown=await readFile(contentPath,"utf8");}catch{}
  records.push({slug:manifest.name,title:manifest.displayName,description:manifest.description||summaryFromMarkdown(markdown,"Skill especializada para desenvolvimento Roblox."),category:"Desenvolvimento Roblox",author:"Roforge",authorUrl:"https://github.com/Hashzin-0",origin:"own",kind:"skill",tags:manifest.tags??["roblox"],sourceUrl:REPOSITORY+"/tree/main/skills/"+directory.name,sourceLabel:"Ver pacote da Skill",packageUrl:REPOSITORY+"/tree/main/skills/"+directory.name,note:manifest.license?"Licença declarada: "+manifest.license:undefined,contentPath,packageRoot:root,entrypointPath:manifest.entrypoint??"SKILL.md"});
 }catch{/* Diretórios sem manifesto não entram no catálogo. */}}
 const luksRoot=join(SKILLS_ROOT,"external","luks"),luks=await readJson<Manifest>(join(luksRoot,"manifest.json"));
 for(const skill of luks.skills??[]){const contentPath=join(ROOT,skill.path);let markdown="";try{markdown=await readFile(contentPath,"utf8");}catch{}
  records.push({slug:skill.id,title:skill.name,description:summaryFromMarkdown(markdown,"Skill da coleção de Luks."),category:skill.category,author:luks.upstream?.author??"Luks",authorUrl:"https://discord.com/users/1554985376731500676",origin:"partner",kind:"skill",tags:["roblox",skill.category,"luks"],sourceUrl:REPOSITORY+"/blob/main/"+skill.path,sourceLabel:"Abrir Skill no Roforge",packageUrl:REPOSITORY+"/tree/main/"+skill.path.slice(0,skill.path.lastIndexOf("/")),note:luks.upstream?.redistributionStatus,contentPath,packageRoot:dirname(contentPath),entrypointPath:basename(contentPath)});}
 const rbxRoot=join(SKILLS_ROOT,"external","rbxui-studio"),rbx=await readJson<Manifest>(join(rbxRoot,"manifest.json"));
 records.push({slug:"rbxui-studio",title:"RbxUiStudio",description:rbx.description??"Skill externa de design de UI Roblox.",category:"Roblox UI & UX",author:rbx.upstream?.author??"MarkRuiz00",authorUrl:"https://github.com/MarkRuiz00",origin:"external",kind:"skill",tags:rbx.tags??["roblox","ui"],sourceUrl:rbx.upstream?.skill,sourceLabel:"Skill original no GitHub",downloadUrl:"https://raw.githubusercontent.com/MarkRuiz00/RbxUiStudio/main/SKILL.md",packageUrl:rbx.upstream?.repository,note:"Referência externa. A licença MIT do repositório foi conferida; assets de terceiros mantêm seus próprios termos.",installCommands:RBXUI_INSTALL_COMMANDS,contentPath:join(rbxRoot,"README.md")});
 const lihRoot=join(SKILLS_ROOT,"external","lihfolk-v2"),lih=await readJson<Manifest>(join(lihRoot,"manifest.json")),up=lih.upstream,commit=up?.referenceCommit??"main",base=(up?.repository??"https://github.com/lihfolk-cy/v2-vault").replace(/\/$/,"");
 const descriptions:Record<string,string>={"lihfolk-ui":"Design system de menus cartoon/simulator, componentes, temas, HUD, botões e padrões de interação.","lihfolk-figma":"Pipeline Figma para Roblox ScreenGui, frames, variáveis, mapeamento de propriedades e conversão de JSON.","roblox-ui-builder":"Construção e revisão de HUDs e menus responsivos, safe areas, layout, input, motion e acessibilidade.","quality-score":"Rubricas e avaliação de qualidade, incluindo rubrica e receita específicas para UI.","lihfolk-systems":"Inventário, loja, ovos, quests e recompensas; foco primário em lógica de jogo e serviços.","lihfolk-lookup":"Agente de consulta ao vault para localizar fatos, limites e armadilhas de desenvolvimento Roblox.","council-chair":"Agente que consolida avaliações independentes, evidências, divergências e veredito.","council-member":"Agente revisor independente que avalia uma dimensão com lente e rubrica atribuídas."};
 const rawBase=base.replace(/^https:\/\/github\.com\//,"https://raw.githubusercontent.com/");
 for(const id of [...(lih.catalog?.directSkills??[]),...(lih.catalog?.adjacentSkills??[])])records.push({slug:id,title:id,description:descriptions[id]??"Skill externa relacionada ao desenvolvimento Roblox.",category:"Roblox UI & UX",author:up?.author??"LihFolk",authorUrl:"https://github.com/lihfolk-cy",origin:"external",kind:"skill",tags:["roblox","ui","ux","lihfolk"],sourceUrl:base+"/blob/"+commit+"/skills/"+id+"/SKILL.md",sourceLabel:"Abrir Skill original",downloadUrl:rawBase+"/"+commit+"/skills/"+id+"/SKILL.md",packageUrl:base+"/tree/"+commit+"/skills/"+id,installCommands:LIHFOLK_INSTALL_COMMANDS,note:up?.redistributionStatus});
 for(const id of lih.catalog?.agents??[])records.push({slug:id,title:id,description:descriptions[id]??"Agente externo de apoio ao desenvolvimento Roblox.",category:"Agentes de desenvolvimento",author:up?.author??"LihFolk",authorUrl:"https://github.com/lihfolk-cy",origin:"external",kind:"agent",tags:["roblox","agent","lihfolk"],sourceUrl:base+"/blob/"+commit+"/agents/"+id+".md",sourceLabel:"Abrir agente original",downloadUrl:rawBase+"/"+commit+"/agents/"+id+".md",packageUrl:base+"/tree/"+commit+"/agents",installCommands:LIHFOLK_INSTALL_COMMANDS,note:up?.redistributionStatus});
 const animeRoot=join(SKILLS_ROOT,"external","anime-td-maps");
 records.push({slug:"anime-td-maps",title:"Anime Tower Defense Maps",description:"Criação de mapas de tower defense anime no Blender com gerador procedural, caminhos, construções, vegetação e prévias.",category:"Mapas e cenários",author:"Kim",authorUrl:"https://discord.com/users/1102529638443528202",origin:"external",kind:"skill",tags:["blender","roblox","tower defense","mapas","procedural"],sourceLabel:"Pacote enviado para catalogação",note:"Fonte fornecida pelo usuário; autoria atribuída a Kim conforme informação do usuário. Licença de redistribuição não declarada no pacote. Scripts são disponibilizados para inspeção, jamais executados no servidor.",contentPath:join(animeRoot,"SKILL.md"),packageRoot:animeRoot,entrypointPath:"SKILL.md"});
 const vikRoot=join(SKILLS_ROOT,"external","vik");
 for(const [slug,title,category,tags] of [["roblox-ui-design","Roblox UI Design","Roblox UI & UX",["roblox","ui","ux","responsive"]],["roblox-sim-ui","Roblox Simulator UI — Check-UI","Roblox UI & UX",["roblox","ui","simulator","check-ui"]],["roblox-scripting","Roblox Scripting (Luau)","Desenvolvimento Roblox",["roblox","luau","scripts","networking"]]] as const){
  const packageRoot=join(vikRoot,slug),contentPath=join(packageRoot,"SKILL.md");
  records.push({slug,title,description:summaryFromMarkdown(await readFile(contentPath,"utf8"),"Skill Roblox enviada para catalogação."),category,author:"Vik",authorUrl:"https://discord.com/users/439815122265964549",origin:"external",kind:"skill",tags:[...tags],sourceLabel:"Skill enviada pelo usuário",note:"Autoria atribuída a Vik conforme informação do usuário; origem e licença não verificadas. Dependências externas Ropilot/Check-UI não estão incluídas nem são executadas no Roforge.",contentPath,packageRoot,entrypointPath:"SKILL.md"});
 }
 records.push({
  slug:"roforge-serverless",title:"Roforge Mini MCP Serverless",
  description:"Servidor MCP Streamable HTTP stateless para edição de UI 2D/3D, busca de Skills/assets e exportação Roblox.",
  category:"Roblox UI/UX · MCP",author:"Roforge",authorUrl:"https://github.com/Hashzin-0",
  origin:"own",kind:"mcp",tags:["mcp","serverless","vercel","roblox","ui","2d","3d"],
  sourceUrl:REPOSITORY+"/blob/main/docs/mcp-serverless.md",sourceLabel:"Documentação do servidor",
  note:"Implementado no código da PR; disponível remotamente somente após hospedagem autorizada. Transporte stateless sem armazenamento de sessão.",
  content:"## Roforge Mini MCP\n\n**Endpoint:** POST /api/mcp\n\n**Transporte:** Streamable HTTP stateless (JSON-RPC).\n\n**Ferramentas:** discover, describe, execute, search e validate, além de ferramentas de sessão, Studio e comunidade.\n\n**Skills:** use search para localizar, execute com catalog.entry para carregar instruções e catalog.file para referências.\n\n**Diretriz recomendada:** [Consulta automática de Skills pelo Roforge MCP](/catalogo/diretriz/roforge-mcp-skills) — copie para as instruções do seu agente/IDE.\n\n**Recursos:** documentação dos motores 2D/3D e do MCP.\n\n**Prompts:** criação de UI 2D e 3D.\n\nOperações protegidas exigem autenticação apropriada; consulte docs/mcp-serverless.md."
 });
 records.push(roforgeApi,...apiEntries,...await loadOpenApiCatalogEntries(apiEntries));
 const unique=new Set<string>();for(const item of records){const key=item.kind+":"+item.slug;if(unique.has(key))throw new Error("Entrada duplicada no catálogo: "+key);unique.add(key);}
 return records.sort((a,b)=>a.title.localeCompare(b.title,"pt-BR"));
}
const getCatalogRecords=cache(loadCatalogRecords);
const DOWNLOADABLE_EXTENSIONS=new Set([".md",".mdx",".txt",".json",".mjs",".js",".ts",".tsx",".yaml",".yml",".toml",".lua",".luau",".py",".sh"]);
async function collectPackageFiles(root:string,slug:string,kind:CatalogKind,current=root):Promise<CatalogFile[]>{
 const entries=await readdir(current,{withFileTypes:true});const files:CatalogFile[]=[];
 for(const entry of entries.sort((a,b)=>Number(b.isDirectory())-Number(a.isDirectory())||a.name.localeCompare(b.name,"pt-BR"))){
  if(entry.name.startsWith(".")||entry.name==="node_modules")continue;
  const absolute=join(current,entry.name);
  if(entry.isDirectory()){files.push(...await collectPackageFiles(root,slug,kind,absolute));continue;}
  if(!entry.isFile())continue;
  const path=relative(root,absolute).split(sep).join("/"),extension=extname(entry.name).toLowerCase(),downloadable=kind==="skill"&&DOWNLOADABLE_EXTENSIONS.has(extension),{size}=await stat(absolute);
  files.push({path,size,downloadable,url:downloadable?"/api/v3/catalog/skill/"+encodeURIComponent(slug)+"/file?path="+encodeURIComponent(path):undefined});
 }
 return files;
}
function isRoforgeEndpoint(item:CatalogItem):boolean{
 return item.kind==="api"&&item.origin==="own"&&item.author==="Roforge"&&item.slug!==ROFORGE_API_SLUG&&!!item.endpoint;
}
export async function getRoforgeApiEndpoints():Promise<CatalogItem[]>{
 return (await getCatalogRecords()).filter(isRoforgeEndpoint);
}
export async function roforgeApiMatchesEndpoint(query:string):Promise<boolean>{
 const term=query.trim().toLocaleLowerCase("pt-BR");
 if(!term)return false;
 return (await getRoforgeApiEndpoints()).some(item=>
  [item.title,item.description,item.category,item.endpoint,item.method,...item.tags].join(" ").toLocaleLowerCase("pt-BR").includes(term)
 );
}
/** Public catalog metadata without lifecycle overrides, for server-side grouping only. */
export async function getCatalogGroupingRecords(kind?:CatalogKind){
 return (await getCatalogRecords()).filter(item=>(!kind||item.kind===kind)&&!isRoforgeEndpoint(item));
}
export function projectCatalogIndexRecord(record:CatalogRecord,overrides:Awaited<ReturnType<typeof releaseOverrides>>):CatalogItem{
 const item={...record,availability:overrides.get("catalog:"+record.kind+":"+record.slug)??record.availability??"available"};
 if(item.availability==="available"&&!item.downloadUrl&&item.kind==="skill"&&item.packageRoot&&item.entrypointPath){
  item.downloadUrl="/api/v3/catalog/skill/"+encodeURIComponent(item.slug)+"/file?path="+encodeURIComponent(item.entrypointPath);
 }
 delete item.contentPath;delete item.packageRoot;delete item.entrypointPath;
 return item;
}
export async function getCatalogIndex(kind?:CatalogKind):Promise<CatalogItem[]>{
 const records=await getCatalogGroupingRecords(kind);
 const overrides=await releaseOverrides();
 return records.map(record=>projectCatalogIndexRecord(record,overrides));
}
export async function getCatalogEntry(kind:CatalogKind,slug:string):Promise<CatalogItem|null>{
 const record=(await getCatalogRecords()).find(item=>item.kind===kind&&item.slug===slug);if(!record)return null;
 const {contentPath,packageRoot,entrypointPath,...baseItem}=record;
 const overrides=await releaseOverrides();
 const item={...baseItem,availability:overrides.get("catalog:"+kind+":"+slug)??baseItem.availability??"available"};
 const files=item.availability==="available"&&packageRoot?await collectPackageFiles(packageRoot,slug,kind):undefined;
 const curated=kind==="skill"&&item.origin==="own"&&packageRoot?await loadSkillCuration(slug,packageRoot):undefined;
 const downloadUrl=item.availability!=="available"?undefined:item.downloadUrl??(packageRoot&&entrypointPath?"/api/v3/catalog/skill/"+encodeURIComponent(slug)+"/file?path="+encodeURIComponent(entrypointPath):undefined);
 if(!contentPath)return {...item,files,downloadUrl,...curated};
 try{return {...item,files,downloadUrl,...curated,content:await readFile(contentPath,"utf8")};}catch{return {...item,files,downloadUrl,...curated};}
}
function agentMarkdownUrl(slug:string):string{
 return "/api/v3/catalog/agent/"+encodeURIComponent(slug)+"/file";
}
export async function getCuratedAgentMarkdown(slug:string):Promise<string|null>{
 const record=(await getCatalogRecords()).find(item=>item.kind==="agent"&&item.slug===slug);
 if(record?.downloadUrl!==agentMarkdownUrl(slug))return null;
 return (await getCatalogFile("agent",slug,"AGENT.md"))?.content??null;
}
export async function getCatalogFile(kind:CatalogKind,slug:string,path:string):Promise<{content:string;fileName:string}|null>{
 const record=(await getCatalogRecords()).find(item=>item.kind===kind&&item.slug===slug);
 if(((await releaseOverrides()).get("catalog:"+kind+":"+slug)??record?.availability??"available")!=="available")return null;
 if(!record?.packageRoot||!path||path.includes("\\")||path.startsWith("/")||path.split("/").some(part=>!part||part==="."||part===".."))return null;
 const absolute=resolve(record.packageRoot,path),relativePath=relative(record.packageRoot,absolute);
 if(!relativePath||relativePath===".."||relativePath.startsWith(".."+sep))return null;
 if(!DOWNLOADABLE_EXTENSIONS.has(extname(absolute).toLowerCase()))return null;
 try{const info=await lstat(absolute);if(!info.isFile()||info.isSymbolicLink()||info.size>2_000_000)return null;return {content:await readFile(absolute,"utf8"),fileName:basename(absolute)};}catch{return null;}
}

export async function getCatalogArchive(kind:"skill"|"agent",slug:string):Promise<Buffer|null>{
 const record=(await getCatalogRecords()).find(item=>item.kind===kind&&item.slug===slug);
 if(((await releaseOverrides()).get("catalog:"+kind+":"+slug)??record?.availability??"available")!=="available")return null;
 if(!record?.packageRoot)return null;
 const files=await collectPackageFiles(record.packageRoot,slug,kind);
 if(files.length<=1)return null;
 if(files.length>250)throw new Error("Quantidade de arquivos excede o limite do pacote.");
 const entries:{path:string;content:Buffer}[]=[];let totalBytes=0;
 for(const file of files){
  const absolute=resolve(record.packageRoot,file.path),relativePath=relative(record.packageRoot,absolute);
  if(!relativePath||relativePath===".."||relativePath.startsWith(".."+sep))return null;
  const info=await lstat(absolute);
  if(!info.isFile()||info.isSymbolicLink())return null;
  totalBytes+=info.size;
  if(info.size>5_000_000||totalBytes>20_000_000)throw new Error("Pacote excede o limite de tamanho.");
  entries.push({path:slug+"/"+file.path,content:await readFile(absolute)});
 }
 return createZipArchive(entries);
}
