"use client";
import {useEffect,useId,useRef,useState,type PointerEvent,type ReactNode} from "react";
import {ChevronLeft,ChevronRight} from "lucide-react";
import {referenceMotion} from "@/lib/reference-feedback";

export function ReferenceCatalogCarousel({id,title,caption,count,children,more,pending=false}:{
 id:string;title:string;caption?:string;count:number;children:ReactNode;more?:()=>void;pending?:boolean;
}){
 const heading=useId();
 const rail=useRef<HTMLDivElement>(null);
 const gesture=useRef<{pointer:number;x:number;y:number;scroll:number;dragging:boolean}|null>(null);
 const suppressClick=useRef(false);
 const [edges,setEdges]=useState({before:false,after:false});
 useEffect(()=>{
  const el=rail.current;if(!el)return;
  const measure=()=>{
   const before=el.scrollLeft>2,after=el.scrollLeft+el.clientWidth<el.scrollWidth-2;
   setEdges(old=>old.before===before&&old.after===after?old:{before,after});
  };
  measure();
  const observer=new ResizeObserver(measure);observer.observe(el);
  const changes=new MutationObserver(measure);changes.observe(el,{childList:true});
  el.addEventListener("scroll",measure,{passive:true});
  return()=>{observer.disconnect();changes.disconnect();el.removeEventListener("scroll",measure);};
 },[count]);
 function move(direction:number){
  const track=rail.current,first=track?.firstElementChild;
  if(!track||!(first instanceof HTMLElement))return;
  track.scrollBy({left:direction*(first.offsetWidth+parseFloat(getComputedStyle(track).columnGap||"20")),behavior:referenceMotion()?"smooth":"instant"});
 }
 function startTouch(event:PointerEvent<HTMLDivElement>){
  if(event.pointerType!=="touch"||!event.isPrimary)return;
  const el=event.currentTarget;
  suppressClick.current=false;
  if(el.scrollWidth<=el.clientWidth+2)return;
  gesture.current={pointer:event.pointerId,x:event.clientX,y:event.clientY,scroll:el.scrollLeft,dragging:false};
 }
 function dragTouch(event:PointerEvent<HTMLDivElement>){
  const state=gesture.current;
  if(!state||state.pointer!==event.pointerId)return;
  const dx=event.clientX-state.x,dy=event.clientY-state.y,el=event.currentTarget;
  if(!state.dragging){
   if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){gesture.current=null;return;}
   if(Math.abs(dx)<9||Math.abs(dx)<=Math.abs(dy))return;
   state.dragging=true;
   suppressClick.current=true;
   el.setPointerCapture(event.pointerId);
   el.dataset.dragging="";
  }
  el.scrollLeft=state.scroll-dx;
 }
 function endTouch(event:PointerEvent<HTMLDivElement>){
  const state=gesture.current;if(!state||state.pointer!==event.pointerId)return;
  gesture.current=null;
  if(!state.dragging)return;
  const el=event.currentTarget,first=el.firstElementChild;
  const position=el.scrollLeft;
  delete el.dataset.dragging;
  if(first instanceof HTMLElement){
   const stride=first.offsetWidth+parseFloat(getComputedStyle(el).columnGap||"20");
   const target=Math.min(el.scrollWidth-el.clientWidth,Math.round(position/stride)*stride);
   el.scrollTo({left:target,behavior:referenceMotion()?"smooth":"instant"});
  }
 }
 return <section className="rf-reference-shelf rf-theme-shelf" data-carousel-id={id} aria-labelledby={heading}>
  <div className="rf-catalog-section-heading">
   <div>
    <div className="rf-catalog-shelf-title">
     <h2 id={heading}>{title}</h2>
     {more&&<button type="button" className="rf-reference-more" disabled={pending} onClick={more}>{pending?"Carregando…":"Mais em "+title}</button>}
    </div>
    {caption&&<p>{caption}</p>}
   </div>
   <div className="rf-theme-shelf-controls">
    <span>{count.toLocaleString("pt-BR")} {count===1?"recurso":"recursos"}</span>
    <div className="rf-catalog-arrows">
     <button type="button" onClick={()=>move(-1)} disabled={!edges.before} aria-label={"Voltar em "+title}><ChevronLeft size={18}/></button>
     <button type="button" onClick={()=>move(1)} disabled={!edges.after} aria-label={"Avançar em "+title}><ChevronRight size={18}/></button>
    </div>
   </div>
  </div>
  <div className="grid rf-carousel" data-tab-field-track="" ref={rail}
   onPointerDownCapture={startTouch} onPointerMove={dragTouch} onPointerUp={endTouch} onPointerCancel={endTouch}
   onClickCapture={event=>{if(suppressClick.current&&event.detail>0){suppressClick.current=false;event.preventDefault();event.stopPropagation();}}}>{children}</div>
 </section>;
}
