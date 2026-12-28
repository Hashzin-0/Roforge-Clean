"use client";
import {CircleHelp,MessageSquareText,Plus} from "lucide-react";
import "./catalog-editorial-panels.css";
import {FloatingField,FloatingNote} from "@/components/ui/floating-field";
import {useCallback,useEffect,useState,type FormEvent} from "react";
import {useAuthUser} from "@/lib/supabase/use-auth";
import {communityRequest,enc,errorText,nsForKey} from "./phase4-client";
type FAQ={id:string;question:string;answer:string;position:number};
export function CommunityFAQ({resourceKey,namespace}:{resourceKey:string;namespace?:"v3"|"v3.5"}){
 const {user}=useAuthUser();const ns=namespace??nsForKey(resourceKey),root="/api/"+ns+"/community";
 const scope=root+":"+resourceKey+":"+(user?.id??"");
 const [manageScope,setManageScope]=useState(""),[items,setItems]=useState<FAQ[]>([]),[loading,setLoading]=useState(true);
 const [question,setQuestion]=useState(""),[answer,setAnswer]=useState(""),[threadId,setThreadId]=useState(""),[replyId,setReplyId]=useState("");
 const [edit,setEdit]=useState<string|null>(null),[editQuestion,setEditQuestion]=useState(""),[editAnswer,setEditAnswer]=useState("");
 const [error,setError]=useState(""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 const load=useCallback(async()=>{
  const result=await communityRequest(root+"/faq/"+enc(resourceKey));
  setManageScope(result.can_manage===true?scope:"");setItems((result.results??[]) as FAQ[]);
 },[root,resourceKey,scope]);
 useEffect(()=>{void load().catch(e=>setError(errorText(e))).finally(()=>setLoading(false));},[load]);
 const own=Boolean(user&&manageScope===scope);
 async function act(path:string,method:string,data?:unknown){
  setBusy(true);setError("");setMessage("");
  try{await communityRequest(root+path,method,data);setMessage("Perguntas frequentes atualizadas.");await load();return true;}
  catch(e){setError(errorText(e));return false;}finally{setBusy(false);}
 }
 async function submit(e:FormEvent){
  e.preventDefault();
  const success=await act("/faq","POST",{resource_key:resourceKey,question,answer,position:items.length*10});
  if(success){setQuestion("");setAnswer("");}
 }
 async function convert(e:FormEvent){
  e.preventDefault();
  const success=await act("/faq/from-discussion","POST",{resource_key:resourceKey,thread_id:threadId,reply_id:replyId});
  if(success){setThreadId("");setReplyId("");}
 }
 async function update(e:FormEvent){
  e.preventDefault();if(!edit)return;
  const success=await act("/faq/"+edit,"PATCH",{question:editQuestion,answer:editAnswer});
  if(success)setEdit(null);
 }
 return <section className="community-section phase4-module rf-editorial-panel">
 <header className="rf-editorial-header"><span><CircleHelp aria-hidden="true" size={16}/> Guia do recurso</span><h2>Perguntas frequentes</h2><p>Respostas mantidas pelo autor, incluindo dúvidas resolvidas nas discussões da comunidade.</p></header>
 {error&&<p role="alert" className="community-error">{error}</p>}{message&&<p role="status">{message}</p>}
 {items.length?<div className="phase4-faq">{items.map(item=><details key={item.id}><summary>{item.question}</summary><p>{item.answer}</p>
 {own&&<div className="community-row"><button type="button" onClick={()=>{setEdit(item.id);setEditQuestion(item.question);setEditAnswer(item.answer);}}>Editar</button><button type="button" disabled={busy} onClick={()=>void act("/faq/"+item.id,"DELETE")}>Excluir</button></div>}</details>)}</div>:<div className="rf-editorial-empty" role="status"><MessageSquareText aria-hidden="true" size={22}/><p>{loading?"Carregando perguntas…":error?"Não foi possível carregar as perguntas.":"Nenhuma pergunta frequente publicada por enquanto."}</p></div>}
 {own&&<><form className="community-form phase4-form" onSubmit={e=>void submit(e)}><h3><Plus aria-hidden="true" size={19}/> Adicionar pergunta</h3>
 <FloatingField label="Pergunta" required minLength={5} maxLength={250} value={question} onChange={e=>setQuestion(e.target.value)}/>
 <FloatingNote label="Resposta" required minLength={5} maxLength={5000} value={answer} onChange={e=>setAnswer(e.target.value)}/>
 <button className="rf-editorial-primary" disabled={busy} type="submit">Publicar pergunta</button></form>
 {resourceKey.startsWith("community:")&&<form className="community-form phase4-form" onSubmit={e=>void convert(e)}><h3>Converter discussão respondida</h3>
 <FloatingField label="ID da discussão" required value={threadId} onChange={e=>setThreadId(e.target.value)}/>
 <FloatingField label="ID da resposta a destacar" required value={replyId} onChange={e=>setReplyId(e.target.value)}/>
 <button disabled={busy} type="submit">Converter para FAQ</button></form>}
 {edit&&<form className="community-form phase4-form" onSubmit={e=>void update(e)}><h3>Editar FAQ</h3>
 <FloatingField label="Pergunta" required value={editQuestion} onChange={e=>setEditQuestion(e.target.value)}/>
 <FloatingNote label="Resposta" required value={editAnswer} onChange={e=>setEditAnswer(e.target.value)}/>
 <div className="community-row"><button disabled={busy}>Salvar</button><button type="button" onClick={()=>setEdit(null)}>Cancelar</button></div></form>}</>}
 </section>;
}
