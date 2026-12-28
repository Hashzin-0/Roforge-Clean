"use client";

import React,{useLayoutEffect,useRef,useState,type ReactNode} from "react";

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

function measureFallback() {
 if(scrollFrame)return;
 scrollFrame=requestAnimationFrame(()=>{
  scrollFrame=0;
  for(const node of pending.keys()){
   const r=node.getBoundingClientRect(),track=node.closest(".rf-carousel")?.getBoundingClientRect();
   if(r.width>0&&r.height>0&&r.left<Math.min(innerWidth,track?.right??Infinity)&&
      r.right>Math.max(0,track?.left??0)&&r.top<Math.min(innerHeight,track?.bottom??Infinity)&&
      r.bottom>Math.max(0,track?.top??0))reveal(node);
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
