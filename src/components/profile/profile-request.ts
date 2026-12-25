"use client";
import {supabaseBrowser} from "@/lib/supabase/client";

export const profilePath=(username:string)=>"/api/v1/community/profiles/"+encodeURIComponent(username);

// Keep only the current account's lightweight identity warm, never the full
// acervo. This is in-memory and keyed to the current session, not a shared cache.
let warm:{token:string;expires:number;value:Promise<unknown>}|undefined;
const warmFor=20_000;
export const OWN_AVATAR_CHANGED="roforge:own-avatar-changed";
export type OwnAvatarUpdate={id:string;url:string};

export function invalidateOwnProfileIdentity(){warm=undefined;}

export function announceOwnAvatar(update:OwnAvatarUpdate){
 invalidateOwnProfileIdentity();
 window.dispatchEvent(new CustomEvent<OwnAvatarUpdate>(OWN_AVATAR_CHANGED,{detail:update}));
}

export async function profileRequest(path:string,method="GET",body?:Record<string,unknown>,prefetch=false){
 const {data:{session}}=await supabaseBrowser().auth.getSession();
 const token=session?.access_token;
 const warmable=!!token&&method==="GET"&&path===profilePath("me")+"?section=identity";
 if(warm?.token!==token)warm=undefined;
 if(prefetch&&(!warmable||!token))return;
 if(warmable&&warm&&Date.now()<warm.expires)return warm.value;
 const value=fetch(path,{method,headers:{
  ...(token?{Authorization:"Bearer "+token}:{}),...(body?{"Content-Type":"application/json"}:{})
 },body:body?JSON.stringify(body):undefined,cache:"no-store"}).then(async response=>{
  const data=await response.json().catch(()=>({error:"Resposta inválida"}));
  if(!response.ok)throw new Error(String(data.error??"Falha ao acessar perfil"));
  return data;
 });
 if(warmable&&token){
  warm={token,expires:Date.now()+warmFor,value};
  void value.catch(()=>{if(warm?.value===value)warm=undefined;});
 }
 if(method!=="GET")warm=undefined;
 return value;
}

export function prefetchOwnProfile(){
 const connection=(navigator as Navigator & {connection?:{saveData?:boolean;effectiveType?:string}}).connection;
 if(connection?.saveData||connection?.effectiveType?.endsWith("2g"))return;
 void profileRequest(profilePath("me")+"?section=identity","GET",undefined,true).catch(()=>{});
}


export async function streamProfileArchive(username:string,signal:AbortSignal,onEvent:(event:Record<string,unknown>)=>void){
 const {data:{session}}=await supabaseBrowser().auth.getSession();
 const response=await fetch(profilePath(username)+"?section=archive",{
  cache:"no-store",signal,headers:session?{Authorization:"Bearer "+session.access_token}:{}
 });
 if(!response.ok||!response.body)throw new Error("Acervo indisponível.");
 const reader=response.body.pipeThrough(new TextDecoderStream()).getReader();
 let pending="";
 const emit=(line:string)=>{
  const event:unknown=JSON.parse(line);
  if(event&&typeof event==="object"&&!Array.isArray(event))onEvent(event as Record<string,unknown>);
 };
 try {
  for(;;){
   const {value,done}=await reader.read();
   if(done)break;
   pending+=value;
   let newline=pending.indexOf("\n");
   while(newline!==-1){
    const line=pending.slice(0,newline).trim();
    if(line)emit(line);
    pending=pending.slice(newline+1);
    newline=pending.indexOf("\n");
   }
  }
  if(pending.trim())emit(pending.trim());
 }finally{reader.releaseLock();}
}
