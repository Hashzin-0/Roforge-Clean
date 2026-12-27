"use client";
import {supabaseBrowser} from "@/lib/supabase/client";
export type Resource={key:string;title:string;description:string;kind:string;category:string;url:string;owner_id:string|null;tags:string[];version?:string};
export const nsForKey=(key:string):"v3"|"v3.5"=>{
 if(key.startsWith("catalog:asset:"))return "v3.5";
 return "v3";
};
export const enc=(s:string)=>encodeURIComponent(s);
export async function communityRequest(path:string,method="GET",body?:unknown):Promise<Record<string,unknown>>{
 const {data:{session}}=await supabaseBrowser().auth.getSession();
 const r=await fetch(path,{method,cache:"no-store",headers:{
  ...(body!==undefined?{"Content-Type":"application/json"}:{}),
  ...(session?{Authorization:"Bearer "+session.access_token}:{})
 },...(body!==undefined?{body:JSON.stringify(body)}:{})});
 const data:Record<string,unknown>=await r.json().catch(()=>({error:"INVALID_RESPONSE"}));
 if(!r.ok)throw new Error(String(data.error??"HTTP "+r.status));
 return data;
}
export const errorText=(e:unknown)=>e instanceof Error?e.message:"Operação indisponível";
export function encodeMedia(file:File){return encodeMediaFor(file,["image/png","image/jpeg","video/mp4"],"Envie PNG, JPG ou MP4");}
export async function encodeMediaFor(file:File,allowed:readonly string[],formatError="Formato de mídia não aceito"):Promise<{name:string;mediaType:string;content:string}>{
 if(file.size>1_500_000)throw new Error("Mídia maior que 1,5 MB");
 if(!allowed.includes(file.type))throw new Error(formatError);
 const data=new Uint8Array(await file.arrayBuffer());
 let binary="";for(let i=0;i<data.length;i+=8192)binary+=String.fromCharCode(...data.subarray(i,i+8192));
 return {name:file.name,mediaType:file.type,content:btoa(binary)};
}
