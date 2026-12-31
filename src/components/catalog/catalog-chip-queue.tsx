"use client";

import {useVisualFeature} from "@/lib/use-visual-experience";
import {useLazyVisualModule} from "@/lib/use-lazy-visual-module";
import {useEffect,useLayoutEffect,useRef,useState,useId,type MouseEvent,type ReactNode} from "react";
import {catalogChipSlots,cycleCatalogChip,reconcileChipOrder,sealTapAction} from "./catalog-chip-order";
import type {ChipKind} from "./catalog-chip-motion";
const loadChips=()=>Promise.all([import("./catalog-chip-motion"),import("./catalog-dimensional-cut")])
 .then(([motion,dimensions])=>({...motion,...dimensions}));

type Item={key:string;label:string;description?:string;tone?:string;icon?:ReactNode};
type Shift={x:number;y:number};
type Move={key:string;before:Map<string,Shift>;focus:boolean;slot:number};

export function CatalogChipQueue({kind,items,capacity,ownerKey}:{kind:ChipKind;items:readonly Item[];capacity:number;ownerKey?:string}){
 const seals=kind==="seal",root=useRef<HTMLDivElement>(null);
 const [order,setOrder]=useState<string[]>([]),[leaving,setLeaving]=useState<string>(),[disclosed,setDisclosed]=useState<string>();
 const [announcement,setAnnouncement]=useState("");
 const [arrival,setArrival]=useState(0);
 const tooltipId=useId();
 const byKey=new Map(items.map(item=>[item.key,item]));
 const current=reconcileChipOrder(order,items.map(item=>item.key));
 const {visible,hidden}=catalogChipSlots(current,capacity,seals);
 const locked=useRef(false),timer=useRef<number|undefined>(undefined),move=useRef<Move|null>(null);
 const ghosts=useRef<Array<()=>void>>([]);
 const extras=useLazyVisualModule(useVisualFeature("cardFeedback"),loadChips);
 const lastExtras=useRef<typeof extras>(undefined),commit=useRef<(()=>void)|undefined>(undefined);
 const running=useRef(new Set<Animation>());
 const previousOwner=useRef(ownerKey);
 useLayoutEffect(()=>{
  if(previousOwner.current===ownerKey)return;
  previousOwner.current=ownerKey;
  // The same visual rail can now represent another resource. Finish no
  // pending click, tooltip, ghost or animation on that new resource.
  window.clearTimeout(timer.current);locked.current=false;commit.current=undefined;move.current=null;
  ghosts.current.forEach(remove=>remove());ghosts.current=[];
  running.current.forEach(animation=>animation.cancel());running.current.clear();
  setLeaving(undefined);setDisclosed(undefined);setAnnouncement("");
 },[ownerKey]);
 function track(animation:Animation|undefined){
  if(!animation)return;
  running.current.add(animation);
  const done=()=>running.current.delete(animation);
  void animation.finished.then(done,done);
 }
 useLayoutEffect(()=>{
  if(extras){lastExtras.current=extras;return;}
  window.clearTimeout(timer.current);ghosts.current.forEach(remove=>remove());ghosts.current=[];
  running.current.forEach(animation=>animation.cancel());running.current.clear();
  root.current?.getAnimations({subtree:true}).filter(a=>a.id.startsWith("rf-chip-")).forEach(a=>a.cancel());
  lastExtras.current?.cancelDimensionalEffects();lastExtras.current=undefined;
  commit.current?.();
 },[extras]);

 useEffect(()=>{
  const node=root.current;
  if(!extras||!node||!extras.catalogChipMotionAllowed())return;
  // Only nearby, revealed queues warm the shared sprite. This does not
  // schedule downloads for offscreen catalog cards.
  if(typeof IntersectionObserver==="undefined"){extras.warmDimensionalCut(kind);return;}
  const observer=new IntersectionObserver(entries=>{
   if(entries.some(entry=>entry.isIntersecting)){extras.warmDimensionalCut(kind);observer.disconnect();}
  },{rootMargin:"180px"});
  observer.observe(node);
  return()=>observer.disconnect();
 },[extras,kind,items.length]);

 useEffect(()=>()=>{window.clearTimeout(timer.current);ghosts.current.forEach(remove=>remove());running.current.forEach(a=>a.cancel());},[]);
 useEffect(()=>{
  if(disclosed===undefined)return;
  const close=(event:PointerEvent)=>{if(event.target instanceof Node&&!root.current?.contains(event.target))setDisclosed(undefined);};
  const escape=(event:KeyboardEvent)=>{if(event.key==="Escape"){event.stopPropagation();setDisclosed(undefined);}};
  document.addEventListener("pointerdown",close,true);document.addEventListener("keydown",escape,true);
  return()=>{document.removeEventListener("pointerdown",close,true);document.removeEventListener("keydown",escape,true);};
 },[disclosed]);
 useLayoutEffect(()=>{
  const change=move.current,rail=root.current;
  if(!change||!rail)return;
  move.current=null;
  if(kind==="tag")rail.dispatchEvent(new Event("rf-tag-queue-rotated",{bubbles:true}));
  const nodes=[...rail.querySelectorAll<HTMLElement>("[data-chip-key]")];
  if(change.focus){(nodes[change.slot]??nodes.at(-1))?.focus({preventScroll:true});}
  if(!extras||!extras.catalogChipMotionAllowed())return;
  const waveNode=kind==="tag"?(nodes.find(node=>node.dataset.chipKey===change.key)??nodes.find(node=>!change.before.has(node.dataset.chipKey??""))):undefined;
  for(const node of nodes){
   const key=node.dataset.chipKey??"",previous=change.before.get(key);
   if(!previous||key===change.key){
    const reveal=extras.reforgeCatalogChip(node,kind);track(reveal);
    if(node===waveNode)reveal.addEventListener("finish",()=>{if(node.isConnected)extras.openDimensionalWave(node);},{once:true});
    continue;
   }
   const box=node.getBoundingClientRect();
   if(Math.abs(previous.x-box.left)<1&&Math.abs(previous.y-box.top)<1)continue;
   track(node.animate([
    {translate:`${previous.x-box.left}px ${previous.y-box.top}px`},
    {translate:"0px 0px"},
   ],{duration:365,easing:"cubic-bezier(.2,.72,.24,1)",fill:"backwards"}));
  }
 },[arrival,kind,extras]);

 function activate(event:MouseEvent<HTMLButtonElement>,entry:Item,index:number){
  event.stopPropagation();
  if(locked.current)return;
  const pointer=(event.nativeEvent as PointerEvent).pointerType||(event.detail>0&&matchMedia("(pointer: coarse)").matches?"touch":"mouse");
  if(seals&&sealTapAction(pointer,disclosed,entry.key)==="disclose"){setDisclosed(entry.key);return;}
  setDisclosed(undefined);
  const button=event.currentTarget;
  const focus=document.activeElement===button&&button.matches(":focus-visible");
  const nextOrder=cycleCatalogChip(current,entry.key);
  const nextVisible=catalogChipSlots(nextOrder,capacity,seals).visible;
  const returnsInPlace=nextVisible[index]===entry.key;
  const advance=()=>{
   commit.current=undefined;
   const before=new Map<string,Shift>();
   root.current?.querySelectorAll<HTMLElement>("[data-chip-key]").forEach(node=>{
    const rect=node.getBoundingClientRect();
    before.set(node.dataset.chipKey??"",{x:rect.left,y:rect.top});
   });
   move.current={key:entry.key,before,focus,slot:index};
   setOrder(nextOrder);setLeaving(undefined);setArrival(n=>n+1);
   setAnnouncement((seals?"Selo ":"Tag ")+entry.label+" foi para o fim da fila.");
   locked.current=false;
  };
  if(!extras||!extras.catalogChipMotionAllowed()){advance();return;}
  locked.current=true;commit.current=advance;
  track(extras.illuminateCatalogChip(button,kind));
  extras.openDimensionalCut(button,kind);
  // Let the strike register before freeing the slot. The twin continues after the reflow.
  timer.current=window.setTimeout(()=>{
   const ghost=extras.departCatalogChip(button,kind,entry.label);
   if(ghost.started){
    ghosts.current.push(ghost.remove);
    if(ghosts.current.length>5)ghosts.current.shift()?.();
    setLeaving(entry.key);
   }
   // If the same node returns to the same slot, let its twin clear first;
   // otherwise the falling chip or spinning seal masks its own reveal.
   const clearTime=ghost.started&&returnsInPlace?(seals?414:315):(seals?126:112);
   timer.current=window.setTimeout(advance,clearTime);
  },seals?54:145);
 }

 if(!items.length)return null;
 const hiddenLabels=hidden.map(key=>byKey.get(key)?.label??key).join(", ");
 return <div ref={root} onPointerDownCapture={()=>{if(extras?.catalogChipMotionAllowed())extras.warmDimensionalCut(kind);}} onFocusCapture={()=>{if(extras?.catalogChipMotionAllowed())extras.warmDimensionalCut(kind);}} className={seals?"rf-seals rf-catalog-seal-queue":"rf-showcase-tags"} aria-label={seals?"Selos":"Tags"}>
  {visible.map((key,index)=>{
   const entry=byKey.get(key)!;
   const tip=tooltipId+"-"+entry.key;
   return <button type="button" key={entry.key} className={seals?"rf-seal rf-queue-seal "+entry.tone:"rf-showcase-tag"}
    data-chip-key={entry.key} data-chip-leaving={leaving===entry.key||undefined}
    data-card-field={seals?undefined:"tag"} data-card-value={seals?undefined:entry.label}
    data-card-seal={seals?entry.label:undefined} data-disclosed={disclosed===key||undefined}
    aria-label={seals?entry.label:`Tag ${entry.label}, mover para o fim`}
    aria-describedby={seals?tip:undefined} title={seals?undefined:entry.label}
    onClick={event=>activate(event,entry,index)}>
    {seals?<>{entry.icon}<span className="rf-seal-tip rf-queue-tooltip" role="tooltip" id={tip}><b>{entry.label}</b>{entry.description&&<>{": "}{entry.description}</>}</span></>:<span>{entry.label}</span>}
    {extras&&<i className="rf-chip-effect" aria-hidden="true"><i className="rf-chip-sweep"/><i className="rf-chip-light"/></i>}
   </button>;
  })}
  {!!hidden.length&&<span className={seals?"rf-seal rf-seal-count":"rf-showcase-tag-overflow"} tabIndex={0}
   aria-label={hidden.length+" ocultos: "+hiddenLabels} title={hiddenLabels} onClick={event=>event.stopPropagation()}
   data-card-seal={seals?"+ "+hidden.length:undefined} data-card-field={seals?undefined:"tag-overflow"} data-card-value={String(hidden.length)}>
   +{hidden.length}{seals&&<span className="rf-seal-tip" role="tooltip">{hiddenLabels}</span>}
  </span>}
  <span className="rf-showcase-sr" aria-live="polite">{announcement}</span>
 </div>;
}
