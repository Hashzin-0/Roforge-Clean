"use client";
import {ElasticFeedbackText} from "@/components/ui/elastic-label";
import React from "react";
import {useState,useEffect,useLayoutEffect,useRef,useCallback} from "react";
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
export function ResourceSeals({origin,availability,verified=false,curated=false,officialLabel,slots=Infinity,interactive=false,ownerKey}:{slots?:number;ownerKey?:string;origin?:string;availability?:string;verified?:boolean;curated?:boolean;officialLabel?:OfficialCatalogLabel;interactive?:boolean}){
 const seals:Seal[]=[];
 if(officialLabel)seals.push({label:officialLabel,description:OFFICIAL_CATALOG_NOTE,icon:Award,tone:"official"});
 else if(origin==="own")seals.push({label:"Própria",description:"Recurso mantido pelo Roforge.",icon:ShieldCheck,tone:"own"});
 if(origin==="partner")seals.push({label:"Parceiro",description:"Recurso de um parceiro identificado.",icon:Handshake,tone:"partner"});
 if(origin==="external")seals.push({label:"Externa",description:"Recurso de uma fonte externa identificada.",icon:ExternalLink,tone:"external"});
 if(origin==="community")seals.push({label:"Comunidade",description:"Publicação da comunidade.",icon:Layers3,tone:"community"});
 if(verified||curated)seals.unshift({label:CATALOG_VERIFICATION_LABEL,description:verified?"Aprovado na auditoria do Roforge.":CATALOG_VERIFICATION_NOTE,icon:BadgeCheck,tone:"verified"});
 if(availability&&availability!=="available")seals.push({label:availability==="soon"?"Em breve":"Em desenvolvimento",description:"Recurso ainda sem lançamento disponível.",icon:Clock3,tone:"soon"});
 if(!seals.length)return null;
 if(interactive)return <CatalogChipQueue kind="seal" capacity={slots} ownerKey={ownerKey} items={seals.map(({label,description,icon:Icon,tone})=>({key:tone,label,description,tone,icon:<Icon size={13} aria-hidden="true"/>}))}/>;
 const shown=seals.length>slots?seals.slice(0,slots-1):seals;
 const hidden=seals.slice(shown.length);
 const summary=hidden.map(s=>s.label).join(", ");
 return <div className="rf-seals">{shown.map(({label,description,icon:Icon,tone},i)=><span key={label} className={"rf-seal "+tone} data-card-seal={label} tabIndex={0} title={description} style={{animationDelay:(120+i*85)+"ms"}}>
  <Icon size={13}/><span>{label}</span><span className="rf-seal-tip" role="tooltip">{description}</span>
 </span>)}{hidden.length>0&&<span className="rf-seal rf-seal-count" data-card-seal={summary} tabIndex={0} aria-label={summary} title={summary}>+{hidden.length}<span className="rf-seal-tip" role="tooltip">{summary}</span></span>}</div>;
}
export function ResourceSignals({href,resourceKey,metrics,submissionId,namespace="v3",available=true,compact=false,onFeedback}:{href:string;resourceKey:string;metrics?:ResourceMetrics;submissionId?:string;namespace?:"v3"|"v3.5";available?:boolean;compact?:boolean;onFeedback?:(message:string,tone:string)=>void}){
 const {user}=useAuthUser();
 const authenticated=Boolean(user);
 const identity=resourceKey+"|"+(user?.id??"guest");
 const identityRef=useRef(identity);identityRef.current=identity;
 useLayoutEffect(()=>{
  identityRef.current=identity;
  return()=>{if(identityRef.current===identity)identityRef.current="";};
 },[identity]);
 const inFlight=useRef(new Set<string>());
 type SignalState={identity:string;hype:boolean;count:number|undefined;message:string;busy:boolean};
 const [state,setState]=useState<SignalState>(()=>({identity,hype:false,count:metrics?.hypes,message:"",busy:false}));
 // A card can keep its DOM while its resource changes. Never paint a previous
 // resource's vote, message or pending request on the new resource.
 const current=state.identity===identity?state:{identity,hype:false,count:metrics?.hypes,message:"",busy:inFlight.current.has(identity)};
 const {hype,count,message,busy}=current;
 const update=useCallback((key:string,patch:Partial<Omit<SignalState,"identity">>)=>{
  if(identityRef.current!==key)return;
  setState(old=>identityRef.current!==key?old:old.identity===key?{...old,...patch}:{identity:key,hype:false,count:undefined,message:"",busy:false,...patch});
 },[]);
 const localKey="rf-personal-hype:"+resourceKey;
 const publicKey=submissionId?"rf-community-hype:"+(user?.id??"guest")+":"+submissionId
   :"rf-public-hype:"+(user?.id??"guest")+":"+resourceKey;
 useLayoutEffect(()=>{
  let active=false;
  try{active=localStorage.getItem(authenticated?publicKey:localKey)==="1";}catch{/* Storage is optional. */}
  update(identity,{hype:active,busy:inFlight.current.has(identity)});
 },[identity,publicKey,localKey,authenticated,update]);
 useLayoutEffect(()=>{update(identity,{count:metrics?.hypes});},[identity,metrics?.hypes,update]);
 useEffect(()=>{
  function updated(event:Event){
   const {resourceKey:key,hypes,active}=(event as CustomEvent<ReferenceHypeChanged>).detail;
   if(key!==resourceKey)return;
   update(identity,{hype:active,...(hypes===undefined?{}:{count:hypes})});
  }
  window.addEventListener(REFERENCE_HYPE_CHANGED,updated);
  return()=>window.removeEventListener(REFERENCE_HYPE_CHANGED,updated);
 },[resourceKey,identity,update]);
 async function toggle(){
  if(!available||inFlight.current.has(identity))return;
  const report=(text:string,tone:string)=>{
   update(identity,{message:text});
   if(identityRef.current===identity)onFeedback?.(text,tone);
  };
  playCatalogFeedback("hype");
  if(!user){
   if(submissionId){report("Entre para dar Hype.","#ff9a4d");return;}
   try{
    localStorage.setItem(localKey,hype?"0":"1");update(identity,{hype:!hype});
    report(hype?"Hype pessoal removido.":"Salvo neste dispositivo. Entre para contar no ranking.","#ff9a4d");
   }catch{report("Não foi possível salvar o Hype.","#ef8075");}
   return;
  }
  inFlight.current.add(identity);update(identity,{busy:true});
  try{
   const {data:{session}}=await supabaseBrowser().auth.getSession();
   if(!session)throw Error("Entre para dar Hype.");
   if(session.user.id!==user.id)throw Error("A conta mudou. Tente novamente.");
   const headers={"Content-Type":"application/json",Authorization:"Bearer "+session.access_token};
   let wasActive=hype;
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
   try{localStorage.setItem(publicKey,active?"1":"0");}catch{/* Storage is optional. */}
   update(identity,{hype:active,...(hypes===undefined?{}:{count:hypes})});
   report(active?"Hype registrado.":"Hype removido.","#ff9a4d");
   window.dispatchEvent(new CustomEvent<ReferenceHypeChanged>(REFERENCE_HYPE_CHANGED,{detail:{resourceKey,active,hypes}}));
  }catch(e){report(e instanceof Error?e.message:"Falha ao registrar Hype.","#ef8075");}
  finally{inFlight.current.delete(identity);update(identity,{busy:false});}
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
