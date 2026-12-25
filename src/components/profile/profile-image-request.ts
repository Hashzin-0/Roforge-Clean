"use client";

import {safePublicHttps} from "@/lib/catalog-author-links";

export const profileImageTypes=["image/png","image/jpeg","image/webp"] as const;
export type ProfileImageKind="avatar"|"banner";
export type ImageProgress={phase:"sending";percent:number|null}|{phase:"confirming"};

const messages:Record<string,string>={
 IMAGE_TOO_LARGE:"Selecione uma imagem de até 3 MB.",
 INVALID_IMAGE:"A imagem não é um PNG, JPEG ou WebP válido.",
 AUTH_REQUIRED:"Entre novamente para enviar a imagem.",
 FORBIDDEN:"Você não tem permissão para trocar essa imagem.",
 PROFILE_UPDATE_FAILED:"A imagem não foi salva no perfil. Tente novamente.",
 PROFILE_NOT_FOUND:"Não encontramos o perfil para salvar a imagem.",
 SERVICE_UNAVAILABLE:"O envio de imagens está indisponível agora.",
};

export function postProfileImage(path:string,kind:ProfileImageKind,file:File,token:string,onProgress:(state:ImageProgress)=>void,signal:AbortSignal):Promise<string>{
 return new Promise((resolve,reject)=>{
  const xhr=new XMLHttpRequest();
  const cancelled=()=>reject(new DOMException("Envio cancelado.","AbortError"));
  if(signal.aborted){cancelled();return;}
  const abort=()=>xhr.abort();
  signal.addEventListener("abort",abort,{once:true});
  xhr.addEventListener("loadend",()=>signal.removeEventListener("abort",abort),{once:true});
  xhr.upload.addEventListener("progress",event=>{
   const percent=event.lengthComputable&&event.total>0?Math.min(100,Math.floor(event.loaded/event.total*100)):null;
   onProgress({phase:"sending",percent});
  });
  xhr.upload.addEventListener("load",()=>onProgress({phase:"confirming"}));
  xhr.addEventListener("load",()=>{
   const result:unknown=xhr.response;
   const payload=result&&typeof result==="object"?result:{};
   if(xhr.status<200||xhr.status>=300){
    const code="error"in payload?String(payload.error):"";
    reject(new Error(messages[code]??"Não foi possível enviar a imagem. Tente novamente."));return;
   }
   const url="url"in payload?safePublicHttps(payload.url):undefined;
   if(!url){reject(new Error("Não foi possível confirmar o endereço da imagem. Atualize o perfil antes de reenviar."));return;}
   resolve(url);
  });
  xhr.addEventListener("error",()=>reject(new Error("A conexão caiu durante o envio. Tente novamente.")));
  xhr.addEventListener("timeout",()=>reject(new Error("O envio demorou demais. Tente novamente.")));
  xhr.addEventListener("abort",cancelled);
  xhr.open("POST",path+"?kind="+kind);
  xhr.responseType="json";
  xhr.timeout=60_000;
  xhr.setRequestHeader("Authorization","Bearer "+token);
  xhr.setRequestHeader("Content-Type",file.type);
  xhr.send(file);
 });
}
