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
 const storageKey="rf-personal-hype:"+resourceKey;
 useEffect(()=>{
  try{setHype(localStorage.getItem(submissionId?"rf-community-hype:"+(user?.id??"guest")+":"+submissionId:storageKey)==="1");}catch{/* Storage unavailable. */}
 },[storageKey,submissionId,user?.id]);
 async function toggle(){
  if(!available||busy)return;
  playCatalogFeedback("hype");
  if(!submissionId){
   try{localStorage.setItem(storageKey,hype?"0":"1");setHype(!hype);setMessage(hype?"Hype pessoal removido.":"Hype pessoal salvo neste dispositivo.");onFeedback?.(hype?"Hype removido":"Hype salvo neste dispositivo","#ff9a4d");}catch{setMessage("Não foi possível salvar o Hype.");onFeedback?.("Falha ao salvar Hype","#ef8075");}
   return;
  }
  if(!user){setMessage("Entre para dar Hype.");onFeedback?.("Entre para dar Hype","#ff9a4d");return;}
  setBusy(true);
  try{
   const {data:{session}}=await supabaseBrowser().auth.getSession();
   if(!session)throw Error("Entre para dar Hype.");
   const res=await fetch("/api/"+namespace+"/community/reactions",{method:hype?"DELETE":"PUT",headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.access_token},body:JSON.stringify({submission_id:submissionId,kind:"hype"})});
   if(!res.ok)throw Error("Não foi possível registrar o Hype.");
   try{localStorage.setItem("rf-community-hype:"+user.id+":"+submissionId,hype?"0":"1");}catch{/* Storage unavailable. */}
   setCount(n=>n===undefined?undefined:Math.max(0,n+(hype?-1:1)));setHype(!hype);setMessage("Hype atualizado.");onFeedback?.(hype?"Hype removido":"Hype registrado","#ff9a4d");
  }catch(e){setMessage(e instanceof Error?e.message:"Falha ao registrar Hype.");onFeedback?.("Falha ao registrar Hype","#ef8075");}finally{setBusy(false);}
 }
 const reviewUrl=href.split("#")[0];
 return <div className="rf-signals" onClick={e=>{e.stopPropagation();if((e.target as Element).closest("a,button"))playCatalogFeedback("open");}}>
  <UsageIndicator resourceKey={resourceKey} activeOnly={!compact} compact={compact}/>
  <Link href={reviewUrl+"#avaliacoes"} className="rf-signal reviews" title="Consultar avaliações" aria-label={`Avaliações: ${compact?compactCount(metrics?.review_count??0):metrics?.review_count??0}`}><CatalogSignalIcon signal="comments"/><span data-card-field="reviews">{compact?compactCount(metrics?.review_count??0):metrics?.review_count??0}</span></Link>
  <Link href={reviewUrl+"#avaliacoes-positivas"} className="rf-signal positive" title="Consultar avaliações positivas" aria-label={`Avaliações positivas: ${compact?compactCount(metrics?.positive_reviews??0):metrics?.positive_reviews??0}`}><CatalogSignalIcon signal="up" size={13} filled/><span data-card-field="positive">{compact?compactCount(metrics?.positive_reviews??0):metrics?.positive_reviews??0}</span></Link>
  <Link href={reviewUrl+"#avaliacoes-negativas"} className="rf-signal negative" title="Consultar avaliações negativas" aria-label={`Avaliações negativas: ${compact?compactCount(metrics?.negative_reviews??0):metrics?.negative_reviews??0}`}><CatalogSignalIcon signal="down" size={13} filled/><span data-card-field="negative">{compact?compactCount(metrics?.negative_reviews??0):metrics?.negative_reviews??0}</span></Link>
  <button type="button" className="rf-signal hype" aria-pressed={hype} disabled={!available||busy} aria-label={`Hype: ${count??0}`} title={submissionId?"Hype da comunidade":"Hype pessoal neste dispositivo"} onClick={()=>void toggle()}><CatalogSignalIcon signal="hype" filled={hype}/><span data-card-field="hype">{compact?compactCount(count??0):count??0}</span></button>
  {!onFeedback&&message&&<span className="rf-signal-message" role="status"><ElasticFeedbackText>{message}</ElasticFeedbackText></span>}
 </div>;
}
