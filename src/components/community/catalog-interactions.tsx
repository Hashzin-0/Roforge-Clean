"use client";
import {FloatingNote} from "@/components/ui/floating-field";
import {useCallback,useEffect,useState} from "react";
import {useAuthUser} from "@/lib/supabase/use-auth";
import {communityRequest,errorText} from "./phase4-client";
const labels={comment:"Comentário",request:"Pedido",discussion:"Discussão",feedback:"Avaliação"};
type Item={id:string;kind:keyof typeof labels;status:string;body:string;profiles:{username:string;display_name:string}|null};
export function CatalogInteractions({resourceKey}:{resourceKey:string}){
 const {user}=useAuthUser();
 const [items,setItems]=useState<Item[]>([]),[moderate,setModerate]=useState(false),[busy,setBusy]=useState(false);
 const [message,setMessage]=useState(""),[body,setBody]=useState(""),[kind,setKind]=useState("comment");
 const path="/api/v3/catalog/interactions?key="+encodeURIComponent(resourceKey);
 const load=useCallback(async()=>{
  const result=await communityRequest(path);
  setItems(result.items as Item[]);setModerate(result.moderate===true);
 },[path]);
 useEffect(()=>{void load().catch(e=>setMessage(errorText(e)));},[load,user?.id]);
 async function submit(method:string,data:unknown){
  setBusy(true);
  try{await communityRequest(path,method,data);if(method==="POST")setBody("");await load();setMessage(method==="POST"?"Enviado para moderação.":"Decisão registrada.");}
  catch(e){setMessage(errorText(e));}finally{setBusy(false);}
 }
 return <section><h3>Conversa sobre este recurso</h3>{items.length===0&&<p>Envie um comentário, pedido ou avaliação sobre este recurso.</p>}
 {items.map(item=><article className="community-comment" key={item.id}><strong>{labels[item.kind]}</strong>{item.profiles&&<> · <a href={"/perfil/"+encodeURIComponent(item.profiles.username)}>{item.profiles.display_name}</a></>}<p>{item.body}</p>{moderate&&item.status==="pending"&&(["approved","rejected"] as const).map(status=><button key={status} disabled={busy} onClick={()=>void submit("PATCH",{id:item.id,status})}>{status==="approved"?"Aprovar":"Rejeitar"}</button>)}</article>)}
 <form className="community-form" onSubmit={e=>{e.preventDefault();void submit("POST",{kind,body});}}><label>Tipo<select value={kind} onChange={e=>setKind(e.target.value)}>{Object.entries(labels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label><FloatingNote label="Mensagem" minLength={2} maxLength={3000} required value={body} onChange={e=>setBody(e.target.value)}/><button disabled={!user||busy}>{user?"Enviar para moderação":"Entre para participar"}</button></form><p role="status">{message}</p></section>;
}
