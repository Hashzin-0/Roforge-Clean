"use client";

import {useCallback,useEffect,useLayoutEffect,useRef} from "react";

type Field={role:string;value:string};
export type CardFieldSnapshot={id:string;fields:Field[];tagWidth?:number};

type FieldElement=Field&{node:HTMLElement};

function within(a:DOMRect,b:{left:number;right:number;top:number;bottom:number}) {
 return a.width>0&&a.height>0&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
}
function fieldElements(card:HTMLElement):FieldElement[] {
 return Array.from(card.querySelectorAll<HTMLElement>("[data-card-field],[data-card-seal]")).flatMap(node=>{
  const role=node.dataset.cardField??"seal";
  const value=node.dataset.cardSeal??node.dataset.cardValue??node.textContent?.trim()??"";
  // An unresolved count is not data. Keep the registered role but wait for the number.
  return value&&value!=="—"?[{node,role,value}]:[];
 });
}

function visibleCards(root:HTMLElement) {
 let offset=0;
 return Array.from(root.querySelectorAll<HTMLElement>("[data-tab-field-track]")).flatMap(track=>{
  const start=offset;
  offset+=track.children.length;
  const bounds=track.getBoundingClientRect();
  const screen={left:0,top:0,right:window.innerWidth,bottom:window.innerHeight};
  if(!within(bounds,screen))return [];
  const viewport={left:Math.max(0,bounds.left),top:Math.max(0,bounds.top),
   right:Math.min(screen.right,bounds.right),bottom:Math.min(screen.bottom,bounds.bottom)};
  return Array.from(track.children).flatMap((child,index)=>{
   if(child.classList.contains("rf-showcase-slot")&&!child.hasAttribute("data-revealed"))return [];
   const node=child.querySelector<HTMLElement>(".rf-showcase-card");
   return node&&within(node.getBoundingClientRect(),viewport)?[{node,slot:start+index,id:node.dataset.cinemaHref??"",viewport}]:[];
  });
 });
}

/** Seals and tags match by meaning, not by position in their respective rows. */
export function changedCardFields(previous:readonly Field[],next:readonly Field[]) {
 const prior=new Map<string,number>();
 for(const field of previous){const signature=JSON.stringify([field.role,field.value]);prior.set(signature,(prior.get(signature)??0)+1);}
 return next.map(field=>{
  const signature=JSON.stringify([field.role,field.value]),remaining=prior.get(signature)??0;
  if(remaining)prior.set(signature,remaining-1);
  return remaining===0;
 });
}

function motionAllowed() {
 return document.documentElement.dataset.motion!=="off"&&!matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const finish:Keyframe={clipPath:"none",filter:"none",scale:"1",rotate:"0deg",textShadow:"none"};
type FieldMotion={name:string;duration:number;frames:Keyframe[]};

/** Each material reassembles in its own way, without moving the card or layer. */
export function catalogFieldMotion(role:string):FieldMotion {
 if(role==="title")return {name:"forge-cut",duration:780,frames:[
  {clipPath:"polygon(0 42%,0 58%,0 58%,0 42%)",scale:".96 .24",filter:"brightness(1.85)",textShadow:"0 0 15px #ff8a3d"},
  {clipPath:"polygon(0 41%,100% 38%,100% 44%,0 59%)",scale:"1.01 .9",filter:"brightness(1.9)",offset:.24},
  {clipPath:"polygon(0 0,100% 17%,100% 96%,0 100%)",scale:"1 1.08",filter:"brightness(1.28)",textShadow:"0 0 7px #ff9a5a",offset:.56},
  finish,
 ]};
 if(role==="author")return {name:"ink-countercut",duration:640,frames:[
  {clipPath:"polygon(100% 0,100% 0,100% 100%,100% 100%)",filter:"brightness(1.7)"},
  {clipPath:"polygon(54% 0,100% 0,100% 100%,26% 100%)",filter:"brightness(1.48)",offset:.35},
  {clipPath:"polygon(0 0,100% 0,100% 100%,0 100%)",filter:"brightness(1.12)",offset:.71},
  finish,
 ]};
 if(role==="avatar")return {name:"iris-mint",duration:670,frames:[
  {clipPath:"circle(4% at 38% 58%)",scale:".82",filter:"contrast(1.35) saturate(.25)"},
  {clipPath:"circle(28% at 44% 53%)",scale:".97",filter:"contrast(1.24) saturate(.65)",offset:.42},
  {clipPath:"circle(56% at 50% 50%)",scale:"1.035",filter:"contrast(1.08) saturate(1.2)",offset:.76},
  finish,
 ]};
 if(role==="tag"||role==="tag-overflow")return {name:"facet-lock",duration:650,frames:[
  {clipPath:"polygon(50% 0,54% 0,50% 100%,46% 100%)",rotate:"y -55deg",filter:"brightness(1.6)"},
  {clipPath:"polygon(24% 0,100% 0,76% 100%,0 100%)",rotate:"y -19deg",filter:"brightness(1.6)",offset:.44},
  {clipPath:"polygon(0 0,100% 0,100% 100%,0 100%)",rotate:"y 7deg",filter:"brightness(1.13)",offset:.72},
  finish,
 ]};
 if(role==="seal")return {name:"seal-press",duration:680,frames:[
  {clipPath:"polygon(50% 34%,66% 50%,50% 66%,34% 50%)",rotate:"x 68deg",scale:".62",filter:"brightness(1.8)"},
  {clipPath:"polygon(48% 0,100% 48%,52% 100%,0 52%)",rotate:"x 28deg",scale:".88",filter:"brightness(1.53)",offset:.38},
  {clipPath:"polygon(0 0,100% 0,100% 100%,0 100%)",rotate:"x -8deg",scale:"1.05",filter:"brightness(1.2)",offset:.71},
  finish,
 ]};
 return {name:"numeral-develop",duration:490,frames:[
  {clipPath:"inset(45% 0 45% 0)",scale:"1 .34",filter:"brightness(1.9)"},
  {clipPath:"inset(8% 0 47% 0)",scale:"1 .95",filter:"brightness(1.65)",offset:.32},
  {clipPath:"inset(0 0 0 0)",scale:"1 1.12",filter:"brightness(1.18)",offset:.69},
  finish,
 ]};
}

function reveal(node:HTMLElement,role:string,index:number):Animation {
 const {name,duration,frames}=catalogFieldMotion(role);
 const animation=node.animate(frames,{duration,delay:Math.min(index*21,158),easing:"cubic-bezier(.29,.66,.22,1)",fill:"backwards"});
 animation.id="rf-tab-"+name;
 return animation;
}

/** Capture the outgoing visible slots on category intent, then reveal changed fields after commit. */
export function useCatalogFieldTransition(category:string) {
 const root=useRef<HTMLElement>(null);
 const pending=useRef<{from:string;slots:Map<number,CardFieldSnapshot>;ids:Map<string,CardFieldSnapshot>}|null>(null);
 const capture=useCallback((next:string)=>{
  if(next===category||!root.current||!motionAllowed())return;
  const slots=new Map<number,CardFieldSnapshot>(),ids=new Map<string,CardFieldSnapshot>();
  for(const card of visibleCards(root.current)){
   const snapshot={id:card.id,fields:fieldElements(card.node).map(({role,value})=>({role,value})),tagWidth:Number(card.node.dataset.tagNotchWidth??0)};
   slots.set(card.slot,snapshot);ids.set(card.id,snapshot);
  }
  pending.current={from:category,slots,ids};
 },[category]);
 useLayoutEffect(()=>{
  const prior=pending.current,container=root.current;
  if(!prior||prior.from===category||!container)return;
  pending.current=null;
  if(!motionAllowed())return;
  const active=new Set<Animation>();
  const played=new Map<string,Set<string>>();
  const morphed=new WeakSet<HTMLElement>();
  let frame=0;
  let eligible:Set<number>|undefined;
  const scan=()=>{
   if(!motionAllowed())return;
   const visible=visibleCards(container);
   const pendingMotion:{node:HTMLElement;role:string;index:number}[]=[];
   const notches:{node:HTMLElement;width:number}[]=[];
   const rails=new Map<HTMLElement,DOMRect>();
   if(!eligible&&visible.length)eligible=new Set(visible.map(card=>card.slot));
   for(const card of visible){
    if(!eligible?.has(card.slot))continue;
    const before=prior.ids.get(card.id)??prior.slots.get(card.slot);
    if(!morphed.has(card.node)){
     morphed.add(card.node);
     if(before&&before.id!==card.id&&before.tagWidth!==undefined)
      notches.push({node:card.node,width:before.tagWidth});
    }
    const next=fieldElements(card.node);
    const flags=changedCardFields(before?.fields??[],next);
    const key=card.slot+":"+card.id;
    const seen=played.get(key)??new Set<string>();
    played.set(key,seen);
    const ordinal=new Map<string,number>();
    next.forEach(({node,role,value},i)=>{
     const signature=JSON.stringify([role,value]),order=ordinal.get(signature)??0;
     ordinal.set(signature,order+1);
     const token=signature+"#"+order;
     if(!flags[i]||seen.has(token))return;
     const rect=node.getBoundingClientRect();
     if(!within(rect,card.viewport))return;
     const rail=node.closest<HTMLElement>(".rf-showcase-tags");
     if(rail){
      const bounds=rails.get(rail)??rail.getBoundingClientRect();
      rails.set(rail,bounds);
      if(!within(rect,bounds))return;
     }
     seen.add(token);
     pendingMotion.push({node,role,index:i});
    });
   }
   for(const {node,width} of notches)node.dispatchEvent(new CustomEvent("rf-tag-notch-carry",{detail:width}));
   for(const {node,role,index} of pendingMotion){
    const animation=reveal(node,role,index);active.add(animation);
    animation.onfinish=animation.oncancel=()=>active.delete(animation);
   }
  };
  frame=requestAnimationFrame(scan);
  // Late stats can settle once during this transition; ordinary scrolling does not trigger it.
  const observer=new MutationObserver(records=>{
   if(!records.some(({target})=>(target instanceof Element?target:target.parentElement)?.closest("[data-tab-field-track]")))return;
   cancelAnimationFrame(frame);frame=requestAnimationFrame(scan);
  });
  observer.observe(container,{childList:true,subtree:true,characterData:true});
  const timeout=window.setTimeout(()=>observer.disconnect(),1800);
  return()=>{observer.disconnect();window.clearTimeout(timeout);cancelAnimationFrame(frame);active.forEach(animation=>animation.cancel());};
 },[category]);
 useEffect(()=>()=>{pending.current=null;},[]);
 return {root,capture};
}
