"use client";
import {useEffect,useRef,useState} from "react";
import {compactCount} from "@/components/catalog/compact-count";
import {CatalogSignalIcon} from "@/components/catalog/catalog-signal-icon";
import {useAuthUser} from "@/lib/supabase/use-auth";
import {communityRequest,errorText} from "@/components/community/phase4-client";
import {usageEndpoint} from "@/lib/community/usage-key";

export type UsageStats={active:number;total:number;downloads?:{today:number;total:number}};
type Entry={at:number;promise:Promise<UsageStats>};
const cache=new Map<string,Entry>();
const resolved=new Map<string,UsageStats>();
const listeners=new Set<(key:string,stats:UsageStats)=>void>();
export function observeResourceUsage(listener:(key:string,stats:UsageStats)=>void){
 listeners.add(listener);resolved.forEach((stats,key)=>listener(key,stats));
 return()=>{listeners.delete(listener);};
}
// Share requests across cards and retain failures briefly during an outage.
export function getResourceUsageStats(key:string,refresh=false):Promise<UsageStats>{
 const path=usageEndpoint(key);
 if(!path)return Promise.reject(new Error("Chave de recurso inválida"));
 const previous=cache.get(key);
 if(!refresh&&previous&&Date.now()-previous.at<60_000)return previous.promise;
 const promise=communityRequest(path).then(data=>({
  active:Number(data.active??0),total:Number(data.total??0),
  downloads:data.downloads as UsageStats["downloads"]
 }));
 void promise.then(stats=>{if(cache.get(key)?.promise===promise){resolved.set(key,stats);listeners.forEach(listener=>listener(key,stats));}},()=>{});
 cache.set(key,{at:Date.now(),promise});
 if(cache.size>1000){const oldest=cache.keys().next().value;if(oldest!==undefined&&oldest!==key){cache.delete(oldest);resolved.delete(oldest);}}
 return promise;
}
export function UsageIndicator({resourceKey,activeOnly=false,compact=false}:{resourceKey:string;activeOnly?:boolean;compact?:boolean}){
 const element=useRef<HTMLSpanElement>(null);
 const [mode,setMode]=useState<"active"|"total">("active");
 const [result,setResult]=useState<{key:string;stats:UsageStats}|null>(null);
 useEffect(()=>{
  if(!usageEndpoint(resourceKey))return;
  let live=true,near=!compact||typeof IntersectionObserver==='undefined';
  const load=()=>{if(!near||document.visibilityState==="hidden")return;
   void getResourceUsageStats(resourceKey).then(stats=>{if(live)setResult({key:resourceKey,stats});}).catch(()=>{});
  };
  const observer=!near&&element.current?new IntersectionObserver(([entry])=>{
   near=entry.isIntersecting;
   if(near)load();
  },{rootMargin:"100px"}):null;
  if(element.current)observer?.observe(element.current);
  load();
  document.addEventListener("visibilitychange",load);
  window.addEventListener("focus",load);
  return()=>{live=false;observer?.disconnect();document.removeEventListener("visibilitychange",load);window.removeEventListener("focus",load);};
 },[compact,resourceKey]);
 useEffect(()=>{
  if(activeOnly)return;
  const swap=setInterval(()=>{if(document.visibilityState==="visible")setMode(m=>m==="active"?"total":"active");},7000);
  return()=>clearInterval(swap);
 },[activeOnly]);
 const path=usageEndpoint(resourceKey);
 const stats=result?.key===resourceKey?result.stats:resolved.get(resourceKey);
 if(!path)return null;
 const current=activeOnly?"active":mode;
 const isDownload=resourceKey.startsWith("catalog:asset:");
 const amount=isDownload?(current==="active"?stats?.downloads?.today:stats?.downloads?.total):current==="active"?stats?.active:stats?.total;
 const label=isDownload?(current==="active"?"Downloads hoje":"Downloads totais"):(current==="active"?"Utilizando agora":"Usaram historicamente");
 return <span ref={element} className={"community-usage-indicator "+(current==="active"?"is-active":"is-total")} title={amount===undefined?label+" · contagem indisponível":label} aria-label={label+": "+(amount??"contagem indisponível")}>
  <CatalogSignalIcon signal={isDownload?"downloads":"usage"}/><span key={current} className="usage-switch" data-card-field={isDownload?"downloads":"usage"}>{amount===undefined?"—":compact?compactCount(amount):amount.toLocaleString("pt-BR")}</span>
 </span>;
}
export function UsageActivityControl({resourceKey}:{resourceKey:string}){
 const {user}=useAuthUser(),[active,setActive]=useState(false),[error,setError]=useState("");
 useEffect(()=>{
  if(!active||!user)return;
  const path=usageEndpoint(resourceKey);
  if(!path){setActive(false);return;}
  let pending=false,live=true;
  const beat=()=>{if(pending||document.visibilityState!=="visible")return;
   pending=true;
   void communityRequest(path.slice(0,path.lastIndexOf("/")+1)+"heartbeat","POST",{resource_key:resourceKey})
    .then(()=>{if(live){void getResourceUsageStats(resourceKey,true).catch(()=>{});}})
    .catch(e=>{if(live){setError(errorText(e));setActive(false);}})
    .finally(()=>{pending=false;});
  };
  beat();
  const interval=setInterval(beat,45_000);
  const visibility=()=>{if(document.visibilityState==="visible")beat();else setActive(false);};
  document.addEventListener("visibilitychange",visibility);
  return()=>{live=false;clearInterval(interval);document.removeEventListener("visibilitychange",visibility);};
 },[active,user,resourceKey]);
 return <div className="community-usage-control"><UsageIndicator resourceKey={resourceKey}/>
  <button type="button" disabled={!user||!usageEndpoint(resourceKey)} aria-pressed={active} onClick={()=>{setError("");setActive(v=>!v);}}>
   {active?"Encerrar sessão de utilização":"Estou utilizando este recurso"}
  </button>
  {error&&<small role="alert">{error}</small>}
  <small>Contagem baseada em utilização declarada e sessões autenticadas. Não mede execução offline.</small>
 </div>;
}
