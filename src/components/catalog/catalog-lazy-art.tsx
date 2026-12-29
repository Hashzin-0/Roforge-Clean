"use client";

import {useEffect,useRef,useState,type ReactNode} from "react";
import {ImageLoadingReveal} from "@/components/ui/image-loading-reveal";

// One observer for the catalog, including horizontally clipped shelf cards.
const pending = new Map<Element, () => void>();
let observer: IntersectionObserver | undefined;

function nearViewport(element: HTMLElement, load: () => void) {
 if (typeof IntersectionObserver === "undefined") {
  load();
  return;
 }
 observer ??= new IntersectionObserver(entries => {
  for (const entry of entries) {
   if (!entry.isIntersecting) continue;
   const loadEntry = pending.get(entry.target);
   pending.delete(entry.target);
   observer?.unobserve(entry.target);
   loadEntry?.();
  }
 }, {rootMargin: "160px 96px"});
 pending.set(element, load);
 observer.observe(element);
 return () => {
  pending.delete(element);
  observer?.unobserve(element);
 };
}

export function CatalogLazyArt({src,kind="artwork",fallback,priority=false}:{src:string;kind?:"artwork"|"avatar";fallback:ReactNode;priority?:boolean}) {
 return <LazyImage key={src} src={src} kind={kind} fallback={fallback} priority={priority}/>;
}

function LazyImage({src,kind,fallback,priority}:{src:string;kind:"artwork"|"avatar";fallback:ReactNode;priority:boolean}) {
 const element=useRef<HTMLSpanElement>(null);
 const [status,setStatus]=useState<"waiting"|"loading"|"ready"|"missing">(priority?"loading":"waiting");
 useEffect(()=>{
  if (!priority&&element.current) return nearViewport(element.current,()=>setStatus("loading"));
 },[priority]);
 const [surface,setSurface]=useState<"profile"|"catalog"|"other">(priority?"profile":"catalog");
 useEffect(()=>{
  if(priority)return;
  const host=element.current;
  setSurface(host?.closest(".profile-page-shell")?"profile":host?.closest(".rf-catalog-reference")?"catalog":"other");
 },[priority]);
 const staticAvatar=kind==="avatar"&&surface==="catalog";

 return <span ref={element} className="rf-lazy-art" data-state={status} data-kind={kind} aria-hidden="true">
  {status==="missing"?fallback:null}
  {(status==="loading"||status==="ready")&&
   // Catalog sources are already validated by catalogPresentationUrl; no image optimizer fetch.
   // eslint-disable-next-line @next/next/no-img-element
   <img src={src} alt="" loading={priority?"eager":"lazy"} decoding="async" ref={image=>{
    // A cached image can be complete by the time React installs its listeners.
    if(image?.complete) setStatus(image.naturalWidth>0?"ready":"missing");
   }} onLoad={()=>setStatus("ready")} onError={()=>setStatus("missing")}/>}
  {status!=="missing"&&(staticAvatar?
   status!=="ready"&&<span className="rf-lazy-art-skeleton" data-static-reveal="true" aria-hidden="true"/>:
   <ImageLoadingReveal src={status==="waiting"?undefined:src} ready={status==="ready"} profile={surface==="profile"}/>)}
 </span>;
}
