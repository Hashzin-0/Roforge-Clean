import {Buffer} from "node:buffer";
import {lstat,readFile,realpath} from "node:fs/promises";
import {basename,join,relative,sep} from "node:path";
import {cache} from "react";
import {z} from "zod";

export const doomMountRoot="24 Catalogo/Cofres integrados";
export const vaultFileSchema=z.object({path:z.string().min(1).max(600),size:z.number().int().nonnegative().max(500_000_000),kind:z.enum(["image","text","other"])}).strict();
export type IndexedVaultFile=z.infer<typeof vaultFileSchema>;
type Source={slug:string;delivery?:string;availability?:string;redistribution:string;itemCount?:number};
const localSlug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const isPlainVaultPath=(p:string)=>/\.(?:md|txt)$/i.test(p)&&!/[\\:\x00-\x1f\x7f]/.test(p)&&
 p.split("/").every(part=>!!part&&!part.startsWith("."));

export function isDoomTextSource(entry:Source){
 return entry.slug!=="doom"&&localSlug.test(entry.slug)&&entry.slug.length<=90&&
  entry.delivery==="local-markdown-v1"&&entry.availability==="available"&&entry.redistribution==="permitted";
}
export function mountPath(slug:string,path:string){return doomMountRoot+"/"+slug+"/"+path;}
export function splitDoomMountPath(path:string){
 if(!path.startsWith(doomMountRoot+"/")||path.length>600)return null;
 const [slug,...pieces]=path.slice(doomMountRoot.length+1).split("/");
 const child=pieces.join("/");
 if(!localSlug.test(slug)||slug.length>90||!isPlainVaultPath(child))return null;
 return {slug,path:child};
}

export const getLocalVaultNotes=cache(async(slug:string,count?:number)=>{
 if(!localSlug.test(slug)||slug.length>90)throw new Error("Identificador de cofre inválido.");
 const indexPath=join(process.cwd(),"vaults",slug,"index.json");
 const index=await lstat(indexPath);
 if(!index.isFile()||index.isSymbolicLink()||index.size>450_000)throw new Error("Índice de cofre local inválido.");
 const data=z.array(vaultFileSchema).max(200).parse(JSON.parse(await readFile(indexPath,"utf8")));
 if(data.length!==count||new Set(data.map(x=>x.path)).size!==data.length||
    data.some(x=>x.kind!=="text"||x.size<1||x.size>2_000_000||!isPlainVaultPath(x.path)||mountPath(slug,x.path).length>600))
  throw new Error("Índice de vault Markdown inválido.");
 return data;
});

export const readLocalVaultNote=cache(async(slug:string,filePath:string,expectedSize:number):Promise<Buffer|null>=>{
 if(!localSlug.test(slug)||slug.length>90||!isPlainVaultPath(filePath))return null;
 const base=join(process.cwd(),"vaults",slug,"content");
 const abs=join(base,...filePath.split("/"));
 try{
  const stat=await lstat(abs);
  if(!stat.isFile()||stat.isSymbolicLink()||stat.size!==expectedSize)return null;
  const [vaultRoot,realBase,realFile]=await Promise.all([realpath(join(process.cwd(),"vaults")),realpath(base),realpath(abs)]);
  if(relative(vaultRoot,realBase).split(sep).join("/")!==slug+"/content"||
     relative(realBase,realFile).split(sep).join("/")!==filePath)return null;
  const content=await readFile(abs);
  return content.length===expectedSize?content:null;
 }catch(error){if((error as NodeJS.ErrnoException).code==="ENOENT")return null;throw error;}
});

function findNote(index:IndexedVaultFile[],name:string){
 const candidates=[name,name+".md"];
 const direct=index.find(file=>candidates.includes(file.path));
 if(direct)return direct;
 const leaf=basename(name).toLocaleLowerCase("pt-BR");
 const local=index.filter(file=>[leaf,leaf+".md"].includes(basename(file.path).toLocaleLowerCase("pt-BR")));
 return local.length===1?local[0]:undefined;
}
export function scopeDoomWikilinks(content:string,slug:string,index:IndexedVaultFile[]){
 // Preserve fenced examples and inline code, avoiding substitutions inside code fragments.
 let fence:"`"|"~"|null=null;
 return content.split("\n").map(line=>{
  const marker=/^\s{0,3}(`{3,}|~{3,})/.exec(line)?.[1][0] as "`"|"~"|undefined;
  if(marker){if(fence===null)fence=marker;else if(fence===marker)fence=null;return line;}
  if(fence)return line;
  return line.replace(/`[^`]*`|(!?)\[\[([^\]\n]+)\]\]/g,(full,embed:string|undefined,ref:string|undefined)=>{
   if(ref===undefined)return full;
   const [dest,label]=ref.split("|",2);
   const at=dest.indexOf("#");const source=(at<0?dest:dest.slice(0,at)).trim();
   if(!source)return full;
   const target=findNote(index,source);
   if(!target)return label??source;
   return (embed?"!":"")+"[["+mountPath(slug,target.path)+(at<0?"":dest.slice(at))+"|"+(label??basename(target.path))+"]]";
  });
 }).join("\n");
}

export async function readDoomMountedEntry(slug:string,row:IndexedVaultFile,index:IndexedVaultFile[]){
 const original=await readLocalVaultNote(slug,row.path,row.size);
 if(!original||!row.path.toLowerCase().endsWith(".md"))return original;
 return Buffer.from(scopeDoomWikilinks(original.toString("utf8"),slug,index),"utf8");
}
export const readDoomMountedNote=cache(async(slug:string,path:string,itemCount?:number)=>{
 const rows=await getLocalVaultNotes(slug,itemCount);
 const row=rows.find(file=>file.path===path);
 return row?readDoomMountedEntry(slug,row,rows):null;
});
