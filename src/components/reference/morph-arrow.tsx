"use client";
import {useEffect,useRef} from "react";
import {referenceMotion} from "@/lib/reference-feedback";

const straight=[[7,29],[39,29],[31,21],[35,17],[54,31],[35,45],[31,41],[39,33],[7,33]];
const pointed=[[8,5],[60,24],[65,26],[70,30],[63,34],[9,57],[20,33],[17,26],[13,17]];
export function MorphArrow(){
 const svg=useRef<SVGSVGElement>(null),shape=useRef<SVGPathElement>(null),shadow=useRef<SVGPathElement>(null),detail=useRef<SVGGElement>(null);
 useEffect(()=>{
  const el=svg.current,row=el?.closest("a");if(!el||!row)return;
  let value=0,velocity=0,target=0,frame=0,last=0,touchTimer=0;
  const path=()=>{const d=straight.map(([x,y],i)=>{
   const [tx,ty]=pointed[i];return (i?"L":"M")+(x+(tx-x)*value).toFixed(2)+" "+(y+(ty-y)*value).toFixed(2);
  }).join(" ")+" Z";shape.current?.setAttribute("d",d);shadow.current?.setAttribute("d",d);};
  function draw(now:number){
   const dt=Math.min(2,(now-(last||now-16))/16);last=now;
   velocity+=(target-value)*.18*dt;velocity*=Math.pow(.72,dt);value+=velocity*dt;
   if(Math.abs(target-value)<.001&&Math.abs(velocity)<.001){value=target;velocity=0;frame=0;last=0;}else frame=requestAnimationFrame(draw);
   path();const progress=Math.max(0,Math.min(1,value));
   el!.style.setProperty("--morph",String(progress));
   if(detail.current)detail.current.style.opacity=String(progress);
   el!.style.transform=`translateX(${progress*3}px) scale(${1+progress*.07},${1-progress*.04})`;
  }
  function set(next:number){
   if(next===target)return;target=next;
   if(next&&referenceMotion())el!.animate([{filter:"invert(0)"},{filter:"invert(1)",offset:.35},{filter:"invert(0)"}],{duration:500,easing:"ease-in-out"});
   if(!referenceMotion()){value=target;velocity=0;path();el!.style.setProperty("--morph",String(value));if(detail.current)detail.current.style.opacity=String(value);return;}
   if(!frame)frame=requestAnimationFrame(draw);
  }
  const enter=(e:Event)=>{if((e as PointerEvent).pointerType==="mouse")set(1);};
  const leave=(e:Event)=>{if((e as PointerEvent).pointerType==="mouse")set(0);};
  const focus=()=>{if(row.matches(":focus-visible"))set(1);};
  const blur=()=>set(0);
  const down=(e:Event)=>{if((e as PointerEvent).pointerType!=="mouse"){clearTimeout(touchTimer);set(1);touchTimer=window.setTimeout(()=>set(0),1100);}};
  row.addEventListener("pointerenter",enter);row.addEventListener("pointerleave",leave);
  row.addEventListener("focus",focus);row.addEventListener("blur",blur);row.addEventListener("pointerdown",down);
  return()=>{cancelAnimationFrame(frame);clearTimeout(touchTimer);row.removeEventListener("pointerenter",enter);row.removeEventListener("pointerleave",leave);row.removeEventListener("focus",focus);row.removeEventListener("blur",blur);row.removeEventListener("pointerdown",down);};
 },[]);
 return <svg ref={svg} className="morph-arrow" viewBox="0 0 80 66" aria-hidden="true">
  <path ref={shadow} className="morph-arrow-shadow" transform="translate(-4 3)" d="M7 29 L39 29 L31 21 L35 17 L54 31 L35 45 L31 41 L39 33 L7 33 Z"/>
  <path ref={shape} className="morph-arrow-shape" d="M7 29 L39 29 L31 21 L35 17 L54 31 L35 45 L31 41 L39 33 L7 33 Z"/>
  <g ref={detail} className="morph-arrow-detail">
   <path d="M17 17 L32 22 M37 24 L47 27" fill="none" stroke="#f6ffd9" strokeWidth="2.3" strokeLinecap="round"/>
   <path d="M22 44 L59 31" fill="none" stroke="#729d22" strokeWidth="2"/>
   <circle cx="58" cy="58" r="2.5" fill="#e4579a"/>
  </g>
 </svg>;
}
