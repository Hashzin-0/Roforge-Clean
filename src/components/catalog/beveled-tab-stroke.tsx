"use client";
import {useLayoutEffect,useRef} from "react";

export type BevelCorners="all"|"start"|"end";
/** Parallel inset of the same contour used by the owner's clip. */
export function bevelPath(w:number,h:number,cut:number,inset:number,corners:BevelCorners="all"){
 const a=cut+inset*(Math.SQRT2-1);
 if(Math.min(w,h)<=2*inset||w<=a+inset||h<=a+inset)return "";
 const tl=corners!=="end",tr=corners==="all",br=corners!=="start",bl=corners==="all";
 if(corners==="all"&&Math.min(w,h)<=2*a)return "";
 return `M ${tl?a:inset} ${inset} H ${tr?w-a:w-inset}${tr?` L ${w-inset} ${a}`:""} V ${br?h-a:h-inset}${br?` L ${w-a} ${h-inset}`:""} H ${bl?a:inset}${bl?` L ${inset} ${h-a}`:""} V ${tl?a:inset} Z`;

}
export function BeveledTabStroke({cut=12,corners="all",outer=false}:{cut?:number;corners?:BevelCorners;outer?:boolean}){
 const svg=useRef<SVGSVGElement>(null),path=useRef<SVGPathElement>(null),rim=useRef<SVGPathElement>(null);
 useLayoutEffect(()=>{
  const el=svg.current,parent=el?.parentElement,line=path.current;
  if(!el||!parent||!line)return;
  const draw=()=>{
   const declared=Number.parseFloat(getComputedStyle(parent).getPropertyValue("--rf-contour-cut"));
   const actual=Number.isFinite(declared)?declared:cut;
   line.setAttribute("d",bevelPath(el.clientWidth,el.clientHeight,actual,4,corners));
   rim.current?.setAttribute("d",bevelPath(el.clientWidth,el.clientHeight,actual,.65,corners));
  };
  const observer=new ResizeObserver(draw);observer.observe(el);draw();
  return()=>observer.disconnect();
 },[cut,corners,outer]);
 return <svg ref={svg} width="100%" height="100%" className="rf-bevel-tab-stroke" aria-hidden="true" focusable="false">{outer&&<path className="rf-contour-rim" ref={rim} fill="none" stroke="currentColor" strokeWidth="1.3"/>}<path className="rf-contour-focus" ref={path} fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="4 3"/></svg>;
}
