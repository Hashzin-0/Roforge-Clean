"use client";
import {Suspense,useCallback,useEffect,useLayoutEffect,useRef,type ReactNode} from "react";
import {usePathname,useSearchParams} from "next/navigation";

const motionAllowed=()=>!matchMedia("(prefers-reduced-motion: reduce)").matches&&document.documentElement.dataset.motion!=="off";
const routeKey=(url:URL)=>url.pathname+url.search;
function RouteSignal({onRoute}:{onRoute:(key:string)=>void}){
 const path=usePathname(),query=useSearchParams();
 const key=path+(query.size?"?"+query.toString():"");
 useLayoutEffect(()=>onRoute(key),[key,onRoute]);
 return null;
}

/** Five staggered bands cover navigation and uncover the committed route. */
export function PageTransition({children}:{children:ReactNode}){
 const layer=useRef<HTMLDivElement>(null),label=useRef<HTMLSpanElement>(null);
 const current=useRef(""),pending=useRef(false),sequence=useRef(0),timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 const animations=useRef<Animation[]>([]),cover=useRef<Promise<void>>(Promise.resolve());
 const reset=useCallback(()=>{
  sequence.current++;clearTimeout(timer.current);
  animations.current.forEach(a=>a.cancel());animations.current=[];
  if(layer.current)layer.current.dataset.phase="idle";
  pending.current=false;cover.current=Promise.resolve();
 },[]);
 const play=useCallback(async(phase:"cover"|"reveal",name:string)=>{
  const el=layer.current;if(!el)return;
  const id=++sequence.current;
  animations.current.forEach(a=>a.cancel());animations.current=[];
  if(label.current)label.current.textContent=name;
  el.dataset.phase=phase;
  const bands=Array.from(el.querySelectorAll<HTMLElement>(".rf-page-band"));
  const frames=phase==="cover"?[{transform:"scaleY(0)"},{transform:"scaleY(1)"}]:[{transform:"scaleY(1)"},{transform:"scaleY(0)"}];
  const list=bands.map((band,i)=>band.animate(frames,{duration:350,delay:i*45,easing:"cubic-bezier(.16,1,.3,1)",fill:"both"}));
  animations.current=list;
  await Promise.all(list.map(a=>a.finished.catch(()=>{})));
  if(id!==sequence.current)return;
  if(phase==="reveal")reset();
 },[reset]);
 const onRoute=useCallback((key:string)=>{
  if(!current.current){current.current=key;return;}
  if(current.current===key)return;
  const previous=new URL(current.current,location.origin),next=new URL(key,location.origin);
  current.current=key;
  if(previous.pathname===next.pathname&&(next.pathname==="/admin"||next.pathname==="/catalogo")){if(pending.current)reset();return;}
  if(!pending.current&&previous.pathname===next.pathname&&previous.searchParams.get("tab")===next.searchParams.get("tab"))return;
  if(!motionAllowed()){reset();return;}
  clearTimeout(timer.current);
  const name=label.current?.textContent||"Roforge";
  void cover.current.then(()=>play("reveal",name)).then(()=>{pending.current=false;});
 },[play,reset]);
 useEffect(()=>{
  const click=(e:MouseEvent)=>{
   if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||!motionAllowed())return;
   const link=(e.target as Element|null)?.closest<HTMLAnchorElement>("a[href]");
   if(!link||link.target||link.hasAttribute("download")||link.origin!==location.origin||!["http:","https:"].includes(link.protocol))return;
   // Resource links retain their existing card-to-detail motion.
   if(link.hasAttribute("data-cinema-motion"))return;
   const url=new URL(link.href);
   if(location.pathname===url.pathname&&(url.pathname==="/admin"||url.pathname==="/catalogo"))return;
   if(routeKey(url)===routeKey(new URL(location.href)))return;
   if(pending.current)return;
   pending.current=true;
   const name=(link.getAttribute("aria-label")||link.textContent||"Roforge").trim().slice(0,36)||"Roforge";
   // Let the link and its own handlers retain their normal navigation behavior.
   cover.current=play("cover",name);
   timer.current=setTimeout(()=>{void play("reveal",name).then(()=>{pending.current=false;});},8000);
  };
  const pop=()=>{reset();};
  window.addEventListener("click",click,true);window.addEventListener("popstate",pop);
  return()=>{window.removeEventListener("click",click,true);window.removeEventListener("popstate",pop);reset();};
 },[play,reset]);
 return <>
  <Suspense fallback={null}><RouteSignal onRoute={onRoute}/></Suspense>
  {children}
  <div ref={layer} className="rf-page-curtain" data-phase="idle" aria-hidden="true">
   {Array.from({length:5},(_,i)=><i key={i} className="rf-page-band"/>)}
   <span ref={label} className="rf-page-curtain-label"/>
  </div>
 </>;
}
