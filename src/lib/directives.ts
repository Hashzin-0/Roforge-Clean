import {readFile} from "node:fs/promises";
import {join} from "node:path";
import {z} from "zod";

export const DIRECTIVE_LIMITS = {geral:4999,projeto:7999} as const;
export type DirectiveScope = keyof typeof DIRECTIVE_LIMITS;
export type DirectiveOrigin = "own"|"external"|"partner";
export type DirectiveItem = {
  slug:string;title:string;description:string;scope:DirectiveScope;origin:DirectiveOrigin;
  author:string;authorUrl?:string;sourceUrl:string;sourceLabel:string;
  license?:string;tags:string[];characters:number;downloadUrl:string;
};
export type DirectiveDetail = DirectiveItem & {content:string};
type DirectiveManifest = Omit<DirectiveItem,"characters"|"downloadUrl"> & {file:string};
const SOURCE="https://github.com/Hashzin-0/Roforge/blob/main/directives/";
const ENTRIES:readonly DirectiveManifest[]=[
  {slug:"roforge-mcp-skills",title:"Consulta automática de Skills pelo Roforge MCP",description:"Instrução breve para descoberta e carregamento de Skills via ferramentas MCP existentes.",scope:"geral",origin:"own",author:"Roforge",authorUrl:"https://github.com/Hashzin-0",sourceUrl:SOURCE+"roforge-mcp-skills.md",sourceLabel:"Ver arquivo original",license:"MIT (repositório Roforge)",tags:["MCP","Skills","agentes","automação"],file:"roforge-mcp-skills.md"},
  {slug:"roblox-boas-praticas",title:"Desenvolvimento e boas práticas Roblox",description:"Roblox Studio, gameplay, testes e publicação.",scope:"geral",origin:"own",author:"Roforge",authorUrl:"https://github.com/Hashzin-0",sourceUrl:SOURCE+"roblox-boas-praticas.md",sourceLabel:"Ver arquivo original",license:"MIT (repositório Roforge)",tags:["Roblox","Studio"],file:"roblox-boas-praticas.md"},
  {slug:"roblox-ui-ux",title:"Engenharia de interfaces UI/UX Roblox",description:"Interfaces responsivas, acessíveis e reutilizáveis.",scope:"projeto",origin:"own",author:"Roforge",authorUrl:"https://github.com/Hashzin-0",sourceUrl:SOURCE+"roblox-ui-ux.md",sourceLabel:"Ver arquivo original",license:"MIT (repositório Roforge)",tags:["UI","UX","ScreenGui"],file:"roblox-ui-ux.md"},
  {slug:"roblox-luau-arquitetura",title:"Arquitetura e modularidade Luau",description:"Contratos tipados, serviços e ciclo de vida.",scope:"projeto",origin:"own",author:"Roforge",authorUrl:"https://github.com/Hashzin-0",sourceUrl:SOURCE+"roblox-luau-arquitetura.md",sourceLabel:"Ver arquivo original",license:"MIT (repositório Roforge)",tags:["Luau","ModuleScript"],file:"roblox-luau-arquitetura.md"},
  {slug:"roblox-seguranca",title:"Segurança e comunicação cliente-servidor",description:"Remotes, autoridade do servidor e persistência segura.",scope:"projeto",origin:"own",author:"Roforge",authorUrl:"https://github.com/Hashzin-0",sourceUrl:SOURCE+"roblox-seguranca.md",sourceLabel:"Ver arquivo original",license:"MIT (repositório Roforge)",tags:["segurança","RemoteEvent","DataStore"],file:"roblox-seguranca.md"},
  {slug:"roblox-desempenho",title:"Desempenho e otimização Roblox",description:"Perfilamento, memória, replicação e renderização.",scope:"projeto",origin:"own",author:"Roforge",authorUrl:"https://github.com/Hashzin-0",sourceUrl:SOURCE+"roblox-desempenho.md",sourceLabel:"Ver arquivo original",license:"MIT (repositório Roforge)",tags:["performance","MicroProfiler"],file:"roblox-desempenho.md"},
  {slug:"roblox-ui-3d",title:"Interfaces 3D e interações espaciais",description:"SurfaceGui, BillboardGui, ViewportFrame e câmera.",scope:"projeto",origin:"own",author:"Roforge",authorUrl:"https://github.com/Hashzin-0",sourceUrl:SOURCE+"roblox-ui-3d.md",sourceLabel:"Ver arquivo original",license:"MIT (repositório Roforge)",tags:["3D","SurfaceGui","ViewportFrame"],file:"roblox-ui-3d.md"},
  {slug:"roblox-integral",title:"Desenvolvimento integral Roblox",description:"Diretriz completa para desenvolvimento de experiências Roblox.",scope:"geral",origin:"own",author:"Roforge",authorUrl:"https://github.com/Hashzin-0",sourceUrl:SOURCE+"roblox-integral.md",sourceLabel:"Ver arquivo original",license:"MIT (repositório Roforge)",tags:["Roblox","Luau","engenharia","completa"],file:"roblox-integral.md"},
  {slug:"roblox-engenharia-avancada",title:"Engenharia avançada de experiências Roblox",description:"Diretriz completa para desenvolvimento de experiências Roblox.",scope:"projeto",origin:"own",author:"Roforge",authorUrl:"https://github.com/Hashzin-0",sourceUrl:SOURCE+"roblox-engenharia-avancada.md",sourceLabel:"Ver arquivo original",license:"MIT (repositório Roforge)",tags:["Roblox","Luau","engenharia","completa"],file:"roblox-engenharia-avancada.md"},
  {slug:"roblox-essencial",title:"Desenvolvimento essencial Roblox",description:"Diretriz compacta para desenvolvimento de experiências Roblox.",scope:"geral",origin:"own",author:"Roforge",authorUrl:"https://github.com/Hashzin-0",sourceUrl:SOURCE+"roblox-essencial.md",sourceLabel:"Ver arquivo original",license:"MIT (repositório Roforge)",tags:["Roblox","Luau","engenharia","compacta"],file:"roblox-essencial.md"},
  {slug:"roblox-engenharia-compacta",title:"Engenharia compacta de projetos Roblox",description:"Diretriz compacta para desenvolvimento de experiências Roblox.",scope:"projeto",origin:"own",author:"Roforge",authorUrl:"https://github.com/Hashzin-0",sourceUrl:SOURCE+"roblox-engenharia-compacta.md",sourceLabel:"Ver arquivo original",license:"MIT (repositório Roforge)",tags:["Roblox","Luau","engenharia","compacta"],file:"roblox-engenharia-compacta.md"}
];
export const directiveFilterSchema=z.object({
  origin:z.enum(["own","external","partner"]).optional(),
  scope:z.enum(["geral","projeto"]).optional(),
  q:z.string().max(80).optional()
}).strict();
export type DirectiveFilter=z.infer<typeof directiveFilterSchema>;
export function countDirectiveCharacters(text:string){return Array.from(text).length;}
export function validateDirectiveText(scope:DirectiveScope,text:string){
  const characters=countDirectiveCharacters(text);
  if(characters>DIRECTIVE_LIMITS[scope])throw new Error("Diretriz excede o limite de "+DIRECTIVE_LIMITS[scope]+" caracteres.");
  return characters;
}
async function loadEntry(manifest:DirectiveManifest):Promise<DirectiveDetail>{
  const content=(await readFile(join(process.cwd(),"directives",manifest.file),"utf8")).replace(/\r\n/g,"\n").trimEnd();
  const characters=validateDirectiveText(manifest.scope,content);
  const {file:unused,...item}=manifest;
  void unused;
  return {...item,characters,downloadUrl:"/api/v3/catalog/diretriz/"+manifest.slug+"/file",content};
}
export async function getDirectiveIndex():Promise<DirectiveItem[]>{
  const all=await Promise.all(ENTRIES.map(loadEntry));
  return all.map(({content:unused,...item})=>{void unused;return item;});
}
export async function getDirectiveBySlug(slug:string):Promise<DirectiveDetail|null>{
  const entry=ENTRIES.find(item=>item.slug===slug);
  return entry?loadEntry(entry):null;
}
export function filterDirectives(items:readonly DirectiveItem[],filter:DirectiveFilter){
  const q=filter.q?.trim().toLocaleLowerCase("pt-BR")??"";
  return items.filter(item=>(!filter.origin||item.origin===filter.origin)&&(!filter.scope||item.scope===filter.scope)&&(!q||[item.title,item.description,item.author,...item.tags].join(" ").toLocaleLowerCase("pt-BR").includes(q)));
}
