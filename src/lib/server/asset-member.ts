import {createZipArchive} from "../zip-archive";
import {open,readFile} from "node:fs/promises";
import {inflateRawSync} from "node:zlib";
import {createHash} from "node:crypto";
import type {AssetItem} from "../resource-catalog";

type Member=Extract<AssetItem["remote"],{provider:"member"}>;
const pinned="https://raw.githubusercontent.com/Hashzin-0/Roforge/9602d9323e1483f45c99f4760cf37d5ffc5691e8/";
// Tiny, byte-identical copy of one licensed catalog member whose archived ZIP
// is not available in a clean checkout. Match the complete pinned descriptor.
const retainedSvgHash="fca4414435bfa4d53082613986c7985e11caa3b4c18900446d81274a8f16efd2";
function verifyMember(data:Buffer,bytes:number,sha256:string){
 if(data.length!==bytes||createHash("sha256").update(data).digest("hex")!==sha256)throw Error("SOURCE_MISMATCH");
 return data;
}
async function readRemote({path,offset,compressed}:Member,fetcher:typeof fetch){
 const end=offset+compressed-1;
 const response=await fetcher(pinned+path,{headers:{Range:"bytes="+offset+"-"+end,"Accept-Encoding":"identity"},
  redirect:"error",cache:"no-store",signal:AbortSignal.timeout(20000)});
 const partial=response.status===206;
 if(!response.body||(!partial&&response.status!==200)||
    (partial&&!response.headers.get("content-range")?.startsWith("bytes "+offset+"-"+end+"/"))){
  await response.body?.cancel();
  throw Error("SOURCE_UNAVAILABLE");
 }
 const reader=response.body.getReader(),result=Buffer.alloc(compressed);
 let skip=partial?0:offset,written=0;
 try{
  while(written<compressed){
   const {value,done}=await reader.read();
   if(done)throw Error("INCOMPLETE_ARCHIVE");
   const start=Math.min(skip,value.length);
   skip-=start;
   const chunk=value.subarray(start,start+compressed-written);
   result.set(chunk,written);written+=chunk.length;
  }
 }finally{await reader.cancel().catch(()=>undefined);}
 return result;
}

export async function readAssetMember(member:Member,fetcher:typeof fetch=fetch){
 const {path,offset,compressed,bytes,method,sha256}=member;
 if(!/^(?:vaults\/doom\/archives|public\/assets\/files)\/[a-z0-9-]+\/[a-z0-9_-]+\.zip$/.test(path)||
  ![offset,compressed,bytes].every(Number.isSafeInteger)||offset<0||offset+compressed>100000000||
  compressed<1||compressed>33000000||bytes<1||bytes>32000000||(method!==0&&method!==8))throw Error("INVALID_MEMBER");
 if(path==="vaults/doom/archives/iconify-svg/icons-001.zip"&&offset===58&&compressed===231&&method===8&&bytes===491&&sha256===retainedSvgHash){
  const retained=await readFile("assets/member-exact/iconmind-cd-duotone-bold.svg").catch((err:NodeJS.ErrnoException)=>{
   if(err.code!=="ENOENT")throw err;
   return null;
  });
  if(retained)return verifyMember(retained,bytes,sha256);
 }
 const file=await open(path,"r").catch((err:NodeJS.ErrnoException)=>{
  if(err.code!=="ENOENT")throw err;
  return null;
 });
 let input:Buffer;
 if(file){
  try{
   input=Buffer.alloc(compressed);
   if((await file.read(input,0,compressed,offset)).bytesRead!==compressed)throw Error("INCOMPLETE_ARCHIVE");
  }finally{await file.close();}
 }else input=await readRemote(member,fetcher);
 const data=method===8?inflateRawSync(input,{maxOutputLength:bytes}):input;
 return verifyMember(data,bytes,sha256);
}

// Studio expects external images next to the original GLB. Only previews embed images.
export async function memberDelivery(member:Member,preview=false,fetcher:typeof fetch=fetch){
 const source=await readAssetMember(member,fetcher);
 if(!member.textures?.length)return source;
 const images=await Promise.all(member.textures.map(async texture=>({
  path:texture.name,content:await readAssetMember({...texture,provider:"member"},fetcher)
 })));
 if(!preview)return createZipArchive([{path:"model.glb",content:source},...images]);
 const length=source.readUInt32LE(12);
 const doc=JSON.parse(source.subarray(20,20+length).toString()) as {images:{uri?:string}[]};
 for(const image of doc.images){
  if(!image.uri)continue;
  const dependency=images.find(entry=>entry.path===image.uri);
  if(!dependency)throw Error("MISSING_TEXTURE");
  image.uri="data:image/png;base64,"+dependency.content.toString("base64");
 }
 const json=Buffer.from(JSON.stringify(doc));
 const padded=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
 const result=Buffer.concat([source.subarray(0,20),padded,source.subarray(20+length)]);
 result.writeUInt32LE(result.length,8);
 result.writeUInt32LE(padded.length,12);
 return result;
}
