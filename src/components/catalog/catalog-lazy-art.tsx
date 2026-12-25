"use client";

import {useEffect,useRef,useState,type ReactNode} from "react";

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

export function CatalogLazyArt({src,kind="artwork",fallback}:{src:string;kind?:"artwork"|"avatar";fallback:ReactNode}) {
 return <LazyImage key={src} src={src} kind={kind} fallback={fallback}/>;
}

function LazyImage({src,kind,fallback}:{src:string;kind:"artwork"|"avatar";fallback:ReactNode}) {
 const element=useRef<HTMLSpanElement>(null);
 const [status,setStatus]=useState<"waiting"|"loading"|"ready"|"missing">("waiting");
 useEffect(()=>{
  if (element.current) return nearViewport(element.current,()=>setStatus("loading"));
 },[]);
 const skeleton=status==="waiting"||status==="loading";

 return <span ref={element} className="rf-lazy-art" data-state={status} data-kind={kind} aria-hidden="true">
  {status==="missing"?fallback:null}
  {skeleton&&<span className="rf-lazy-art-skeleton"><i/><i/><i/></span>}
  {(status==="loading"||status==="ready")&&
   // Catalog sources are already validated by catalogPresentationUrl; no image optimizer fetch.
   // eslint-disable-next-line @next/next/no-img-element
   <img src={src} alt="" loading="lazy" decoding="async" ref={image=>{
    // A cached image can be complete by the time React installs its listeners.
    if(image?.complete) setStatus(image.naturalWidth>0?"ready":"missing");
   }} onLoad={()=>setStatus("ready")} onError={()=>setStatus("missing")}/>}
 </span>;
}
