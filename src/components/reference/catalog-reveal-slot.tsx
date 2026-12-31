"use client";

import React,{useLayoutEffect,useRef,useState,type ReactNode} from "react";
import {catalogSlotIntersects} from "./catalog-slot-visibility";

const pending = new Map<Element, () => void>();
let intersection: IntersectionObserver | undefined;
let scrollFrame = 0;

function reveal(node: Element) {
 const show=pending.get(node);
 if(!show)return;
 pending.delete(node);
 intersection?.unobserve(node);
 show();
}

/** Synchronous viewport test: layout effects run before the first painted frame.
 * Offscreen slots still wait for IntersectionObserver and mount nothing. */
function visibleNow(node:Element){
 const r=node.getBoundingClientRect(),track=node.closest(".rf-carousel")?.getBoundingClientRect();
 return catalogSlotIntersects(r,{left:0,top:0,right:innerWidth,bottom:innerHeight},track);
}
function measureFallback() {
 if(scrollFrame)return;
 scrollFrame=requestAnimationFrame(()=>{
  scrollFrame=0;
  for(const node of pending.keys()){
   if(visibleNow(node))reveal(node);
  }
  if(!pending.size){
   window.removeEventListener("scroll",measureFallback,true);
   window.removeEventListener("resize",measureFallback);
  }
 });
}

/** Keep the rail's coordinates stable without mounting its assets or controls. */
export function CatalogRevealSlot({render}:{render:()=>ReactNode}){
 const slot=useRef<HTMLDivElement>(null);
 const [shown,setShown]=useState(false);
 useLayoutEffect(()=>{
  const node=slot.current;
  if(!node||shown)return;
  if(visibleNow(node)){setShown(true);return;}
  pending.set(node,()=>setShown(true));
  if(typeof IntersectionObserver!=="undefined"){
   // With a viewport root, IntersectionObserver also intersects each
   // ancestor clipping port, including horizontally scrolling rails.
   intersection??=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting&&entry.intersectionRect.width>0&&entry.intersectionRect.height>0)reveal(entry.target);
   },{threshold:[0,.001]});
   intersection.observe(node);
  }else{
   window.addEventListener("scroll",measureFallback,{capture:true,passive:true});
   window.addEventListener("resize",measureFallback,{passive:true});
   measureFallback();
  }
  return()=>{pending.delete(node);intersection?.unobserve(node);};
 },[shown]);
 return <div ref={slot} className="rf-showcase-slot" data-revealed={shown?"true":undefined}>
  {shown?render():null}
 </div>;
}
