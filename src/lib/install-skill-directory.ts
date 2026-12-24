import {getDestination,type PlatformId} from "./capabilities/platforms";

export type SkillFile={path:string;content:string};
/** Write only into a newly created project directory, after checking every path. */
export async function installSkillDirectory(root:FileSystemDirectoryHandle,platform:PlatformId,name:string,files:SkillFile[]){
 const destination=getDestination(platform,"skill","project",name);
 if(!destination||!files.length||files.length>250)throw new Error("Destino ou pacote inválido.");
 const paths=new Set<string>();
 for(const file of files){
  const parts=file.path.split("/");
  if(!parts.length||parts.some(p=>!p||p==="."||p===".."||p.includes("\\")||p.includes(":")||p.includes("\0"))||paths.has(file.path.toLowerCase()))throw new Error("Caminho de arquivo inválido.");
  paths.add(file.path.toLowerCase());
 }
 const segments=destination.directory.split("/");
 let parent=root;
 for(const segment of segments.slice(0,-1))parent=await parent.getDirectoryHandle(segment,{create:true});
 const leaf=segments[segments.length-1];
 try{
  await parent.getDirectoryHandle(leaf);
  throw new Error("A Skill já existe neste projeto. Nenhum arquivo foi substituído.");
 }catch(error){if(!(error instanceof DOMException&&error.name==="NotFoundError"))throw error;}
 const folder=await parent.getDirectoryHandle(leaf,{create:true});
 for(const file of files){
  const parts=file.path.split("/");
  let dir=folder;
  for(const segment of parts.slice(0,-1))dir=await dir.getDirectoryHandle(segment,{create:true});
  const handle=await dir.getFileHandle(parts[parts.length-1],{create:true});
  const writer=await handle.createWritable();
  await writer.write(file.content);
  await writer.close();
 }
 return destination.directory;
}
