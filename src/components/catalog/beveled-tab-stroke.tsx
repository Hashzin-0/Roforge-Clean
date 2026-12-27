"use client";
import {useLayoutEffect,useRef} from "react";

/** Parallel inset of the same 45° octagon used by the tab's CSS clip. */
export function bevelPath(w:number,h:number,cut:number,inset:number){
 const a=cut+inset*(Math.SQRT2-1);
 if(Math.min(w,h)<=2*a)return "";
 return `M ${a} ${inset} H ${w-a} L ${w-inset} ${a} V ${h-a} L ${w-a} ${h-inset} H ${a} L ${inset} ${h-a} V ${a} Z`;
}
export function BeveledTabStroke({cut=12}:{cut?:number}){
 const svg=useRef<SVGSVGElement>(null),path=useRef<SVGPathElement>(null);
 useLayoutEffect(()=>{
  const el=svg.current,parent=el?.parentElement,line=path.current;
  if(!el||!parent||!line)return;
  const draw=()=>line.setAttribute("d",bevelPath(el.clientWidth,el.clientHeight,cut,4));
  const observer=new ResizeObserver(draw);observer.observe(el);draw();
  return()=>observer.disconnect();
 },[cut]);
 return <svg ref={svg} width="100%" height="100%" className="rf-bevel-tab-stroke" aria-hidden="true" focusable="false"><path ref={path} fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="4 3"/></svg>;
}
