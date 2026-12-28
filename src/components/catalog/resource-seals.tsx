"use client";
import {ElasticFeedbackText} from "@/components/ui/elastic-label";
import React from "react";
import {useState,useEffect} from "react";
import Link from "next/link";
import {Award,BadgeCheck,ShieldCheck,Handshake,ExternalLink,Clock3,Layers3} from "lucide-react";
import {playCatalogFeedback} from "./catalog-feedback";
import {supabaseBrowser} from "@/lib/supabase/client";
import {useAuthUser} from "@/lib/supabase/use-auth";
import {compactCount} from "./compact-count";
import {CatalogSignalIcon} from "./catalog-signal-icon";
import {CatalogChipQueue} from "./catalog-chip-queue";
import {CATALOG_VERIFICATION_LABEL,CATALOG_VERIFICATION_NOTE,OFFICIAL_CATALOG_NOTE,type OfficialCatalogLabel} from "@/lib/catalog-verification";
import {REFERENCE_HYPE_CHANGED,type ReferenceHypeChanged} from "@/lib/catalog-hype";
import {UsageIndicator} from "@/components/security/usage-indicator";

export type ResourceMetrics={positive_reviews?:number;negative_reviews?:number;hypes?:number;review_count?:number};
type Seal={label:string;description:string;icon:typeof ShieldCheck;tone:string};
export function ResourceSeals({origin,availability,verified=false,curated=false,officialLabel,slots=Infinity,interactive=false}:{slots?:number;origin?:string;availability?:string;verified?:boolean;curated?:boolean;officialLabel?:OfficialCatalogLabel;interactive?:boolean}){
 const seals:Seal[]=[];
 if(officialLabel)seals.push({label:officialLabel,description:OFFICIAL_CATALOG_NOTE,icon:Award,tone:"official"});
 else if(origin==="own")seals.push({label:"Própria",description:"Recurso mantido pelo Roforge.",icon:ShieldCheck,tone:"own"});
 if(origin==="partner")seals.push({label:"Parceiro",description:"Recurso de um parceiro identificado.",icon:Handshake,tone:"partner"});
 if(origin==="external")seals.push({label:"Externa",description:"Recurso de uma fonte externa identificada.",icon:ExternalLink,tone:"external"});
 if(origin==="community")seals.push({label:"Comunidade",description:"Publicação da comunidade.",icon:Layers3,tone:"community"});
 if(verified||curated)seals.unshift({label:CATALOG_VERIFICATION_LABEL,description:verified?"Aprovado na auditoria do Roforge.":CATALOG_VERIFICATION_NOTE,icon:BadgeCheck,tone:"verified"});
 if(availability&&availability!=="available")seals.push({label:availability==="soon"?"Em breve":"Em desenvolvimento",description:"Recurso ainda sem lançamento disponível.",icon:Clock3,tone:"soon"});
 if(!seals.length)return null;
 if(interactive)return <CatalogChipQueue kind="seal" capacity={slots} items={seals.map(({label,description,icon:Icon,tone})=>({key:tone,label,description,tone,icon:<Icon size={13} aria-hidden="true"/>}))}/>;
 const shown=seals.length>slots?seals.slice(0,slots-1):seals;
 const hidden=seals.slice(shown.length);
 const summary=hidden.map(s=>s.label).join(", ");
 return <div className="rf-seals">{shown.map(({label,description,icon:Icon,tone},i)=><span key={label} className={"rf-seal "+tone} data-card-seal={label} tabIndex={0} title={description} style={{animationDelay:(120+i*85)+"ms"}}>
  <Icon size={13}/><span>{label}</span><span className="rf-seal-tip" role="tooltip">{description}</span>
 </span>)}{hidden.length>0&&<span className="rf-seal rf-seal-count" data-card-seal={summary} tabIndex={0} aria-label={summary} title={summary}>+{hidden.length}<span className="rf-seal-tip" role="tooltip">{summary}</span></span>}</div>;
}
export function ResourceSignals({href,resourceKey,metrics,submissionId,namespace="v3",available=true,compact=false,onFeedback}:{href:string;resourceKey:string;metrics?:ResourceMetrics;submissionId?:string;namespace?:"v3"|"v3.5";available?:boolean;compact?:boolean;onFeedback?:(message:string,tone:string)=>void}){
 const {user}=useAuthUser();
 const [hype,setHype]=useState(false),[count,setCount]=useState(metrics?.hypes),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 const localKey="rf-personal-hype:"+resourceKey;
 const publicKey=submissionId?"rf-community-hype:"+(user?.id??"guest")+":"+submissionId
   :"rf-public-hype:"+(user?.id??"guest")+":"+resourceKey;
 useEffect(()=>{
  try{setHype(localStorage.getItem(user?publicKey:localKey)==="1");}catch{setHype(false);}
 },[publicKey,localKey,user?.id]);
 useEffect(()=>setCount(metrics?.hypes),[resourceKey,metrics?.hypes]);
 useEffect(()=>{
  function updated(event:Event){
   const {resourceKey:key,hypes,active}=(event as CustomEvent<ReferenceHypeChanged>).detail;
   if(key!==resourceKey)return;
   setHype(active);if(hypes!==undefined)setCount(hypes);
  }
  window.addEventListener(REFERENCE_HYPE_CHANGED,updated);
  return()=>window.removeEventListener(REFERENCE_HYPE_CHANGED,updated);
 },[resourceKey]);
 async function toggle(){
  if(!available||busy)return;
  playCatalogFeedback("hype");
  if(!user){
   if(submissionId){setMessage("Entre para dar Hype.");onFeedback?.("Entre para dar Hype","#ff9a4d");return;}
   try{
    localStorage.setItem(localKey,hype?"0":"1");setHype(!hype);
    const feedback=hype?"Hype pessoal removido.":"Salvo neste dispositivo. Entre para contar no ranking.";
    setMessage(feedback);onFeedback?.(feedback,"#ff9a4d");
   }catch{setMessage("Não foi possível salvar o Hype.");onFeedback?.("Falha ao salvar Hype","#ef8075");}
   return;
  }
  setBusy(true);
  try{
   const {data:{session}}=await supabaseBrowser().auth.getSession();
   if(!session)throw Error("Entre para dar Hype.");
   const headers={"Content-Type":"application/json",Authorization:"Bearer "+session.access_token};
   let wasActive=hype;
   // A new device cannot infer a public vote from historic local-only taps.
   if(!submissionId){
    const state=await fetch("/api/v3/community/catalog-hype?key="+encodeURIComponent(resourceKey),{headers,cache:"no-store"});
    if(!state.ok)throw Error("Não foi possível consultar o Hype.");
    wasActive=(await state.json()).active===true;
   }
   const res=await fetch(submissionId?"/api/"+namespace+"/community/reactions":"/api/v3/community/catalog-hype",{
    method:wasActive?"DELETE":"PUT",headers,body:JSON.stringify(submissionId?{submission_id:submissionId,kind:"hype"}:{key:resourceKey}),
   });
   if(!res.ok){
    const {error}=await res.json().catch(()=>({}));
    throw Error(error==="SELF_REACTION_FORBIDDEN"?"Você não pode dar Hype no seu próprio item.":error==="TERMS_ACCEPTANCE_REQUIRED"?"Aceite os termos para dar Hype.":"Não foi possível registrar o Hype.");
   }
   const {active,hypes}=await res.json() as {active:boolean;hypes?:number};
   try{localStorage.setItem(publicKey,active?"1":"0");}catch{/* Storage unavailable. */}
   setHype(active);if(hypes!==undefined)setCount(hypes);
   const feedback=active?"Hype registrado.":"Hype removido.";
   setMessage(feedback);onFeedback?.(feedback,"#ff9a4d");
   window.dispatchEvent(new CustomEvent<ReferenceHypeChanged>(REFERENCE_HYPE_CHANGED,{detail:{resourceKey,active,hypes}}));
  }catch(e){const feedback=e instanceof Error?e.message:"Falha ao registrar Hype.";setMessage(feedback);onFeedback?.(feedback,"#ef8075");}finally{setBusy(false);}
 }
 const reviewUrl=href.split("#")[0];
 return <div className="rf-signals" onClick={e=>{e.stopPropagation();if((e.target as Element).closest("a,button"))playCatalogFeedback("open");}}>
  <UsageIndicator resourceKey={resourceKey} activeOnly={!compact} compact={compact}/>
  <Link href={reviewUrl+"#avaliacoes"} className="rf-signal reviews" title="Consultar avaliações" aria-label={`Avaliações: ${compact?compactCount(metrics?.review_count??0):metrics?.review_count??0}`}><CatalogSignalIcon signal="comments"/><span data-card-field="reviews">{compact?compactCount(metrics?.review_count??0):metrics?.review_count??0}</span></Link>
  <Link href={reviewUrl+"#avaliacoes-positivas"} className="rf-signal positive" title="Consultar avaliações positivas" aria-label={`Avaliações positivas: ${compact?compactCount(metrics?.positive_reviews??0):metrics?.positive_reviews??0}`}><CatalogSignalIcon signal="up" size={13} filled/><span data-card-field="positive">{compact?compactCount(metrics?.positive_reviews??0):metrics?.positive_reviews??0}</span></Link>
  <Link href={reviewUrl+"#avaliacoes-negativas"} className="rf-signal negative" title="Consultar avaliações negativas" aria-label={`Avaliações negativas: ${compact?compactCount(metrics?.negative_reviews??0):metrics?.negative_reviews??0}`}><CatalogSignalIcon signal="down" size={13} filled/><span data-card-field="negative">{compact?compactCount(metrics?.negative_reviews??0):metrics?.negative_reviews??0}</span></Link>
  <button type="button" className="rf-signal hype" aria-pressed={hype} disabled={!available||busy} aria-label={count===undefined?"Hype":`Hype: ${count}`} title={user||submissionId?"Hype da comunidade":"Hype pessoal neste dispositivo"} onClick={()=>void toggle()}><CatalogSignalIcon signal="hype" filled={hype}/><span data-card-field="hype">{count===undefined?"—":compact?compactCount(count):count}</span></button>
  {!onFeedback&&message&&<span className="rf-signal-message" role="status"><ElasticFeedbackText>{message}</ElasticFeedbackText></span>}
 </div>;
}
