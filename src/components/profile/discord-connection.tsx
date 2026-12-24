"use client";
import { useCallback, useEffect, useState } from "react";
import { beginDiscordLink } from "@/lib/discord-link-browser";
import { supabaseBrowser } from "@/lib/supabase/client";
type Draft={id:string;title:string;elements:string[];created_at:string};
type Project={id:string;name:string;sharedMemory:boolean};
type Status={discordId?:string|null;code?:string;tokenExpiresAt?:string|null;drafts?:Draft[];
 memoryEnabled?:boolean;autoApprove?:boolean;projects?:Project[];nextOffset?:number|null};
export function DiscordConnection(){
 const [status,setStatus]=useState<Status>({});
 const [code,setCode]=useState("");
 const [message,setMessage]=useState("");
 const call=useCallback(async(action:string,options:Record<string,unknown>={})=>{
  try{
   const {data:{session}}=await supabaseBrowser().auth.getSession();
   if(!session)throw new Error();
   const response=await fetch("/api/v1/discord/link",{method:"POST",headers:{Authorization:"Bearer "+session.access_token,"Content-Type":"application/json"},
    body:JSON.stringify({action,...options}),cache:"no-store"});
   if(!response.ok)throw new Error();
   const result=await response.json() as Status;
   if(action==="status"){
    if(options.offset)setStatus(previous=>({...result,projects:[...(previous.projects??[]),...(result.projects??[])]}));
    else setStatus(result);
   }
   else if(action==="create"){setCode(result.code??"");setMessage("Use /gui conectar no Discord em até 10 minutos.");}
   else {setMessage("Configuração salva.");if(action==="unlink")setCode("");}
   return true;
  }catch{setMessage("Não foi possível acessar a conexão Discord.");return false;}
 },[]);
 const update=async(action:string,options:Record<string,unknown>={})=>{if(await call(action,options))await call("status");};
 useEffect(()=>{
  void call("status");
  if(new URLSearchParams(window.location.search).get("discord")==="error")
    setMessage("A autorização não foi concluída. Confira sua conta Discord e tente novamente.");
 },[call]);
 const connect=async()=>{
  setMessage("Abrindo autorização do Discord…");
  try{await beginDiscordLink();}catch(error){setMessage(error instanceof Error?error.message:"Falha na conexão.");}
 };
 return <section aria-label="Conexão Discord" className="rounded-xl border p-4 my-4">
  <h2>Discord · Gui</h2>
  <p>{status.discordId?"Conta conectada: "+status.discordId:"Conecte sua conta para usar o Gui."}</p>
  <p>O Gui usa sua sessão Roforge. Nomes, estrutura de projetos e contexto autorizado podem ser enviados ao Gemini ou OpenRouter. Você pode revogar a conexão e desativar a memória.</p>
  {status.discordId?<><button type="button" onClick={()=>void update("renew")}>Renovar acesso</button>
   <button type="button" onClick={()=>void update("unlink")}>Desconectar</button>
   <fieldset><legend>Memória e colaboração</legend>
    <label><input type="checkbox" checked={status.memoryEnabled??true} onChange={e=>void update("memory",{enabled:e.target.checked})}/> Memória pessoal forte</label>
    <button type="button" onClick={()=>void update("memory",{clear:true})}>Apagar memória pessoal</button>
    <label><input type="checkbox" checked={status.autoApprove??true} onChange={e=>void update("memory",{autoApprove:e.target.checked})}/> Aprovar automaticamente edições de colaboradores</label>
   </fieldset></>:<>
   <button type="button" onClick={()=>void connect()}>Conectar Discord</button>
   <details><summary>Usar código manual</summary>
    <button type="button" onClick={()=>void call("create")}>Gerar código de conexão</button>
   </details>
  </>}
  {(status.projects?.length??0)>0&&<fieldset><legend>Memória compartilhada por projeto</legend>
   {status.projects?.map(p=><label key={p.id}><input type="checkbox" checked={p.sharedMemory}
     onChange={e=>void update("project_memory",{project:p.id,enabled:e.target.checked})}/> {p.name}</label>)}
   {status.nextOffset&&<button type="button" onClick={()=>void call("status",{offset:status.nextOffset})}>Carregar mais projetos</button>}
  </fieldset>}
  {code&&<p><code>{code}</code></p>}
  <button type="button" onClick={()=>void call("status")}>Atualizar estado</button>
  {message&&<p role="status">{message}</p>}
  {status.drafts?.map(d=><p key={d.id}>{d.title} · {d.elements.join(", ")}</p>)}
 </section>;
}
