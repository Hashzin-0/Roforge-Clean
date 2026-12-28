"use client";
import {lazy,Suspense} from "react";
import {useVisualExperience} from "@/lib/use-visual-experience";
import {useEffect,useId,useRef} from "react";
import "./reference-footer.css";
import {glyphMetrics,width,height,baseline,quietPath} from "./reference-footer-geometry";

const Visual=lazy(()=>import("./reference-footer-effects").then(m=>({default:m.ReferenceFooterEffects})));
export function ReferenceFooter({top="#top"}:{top?:string}){
 const id="rf-footer-"+useId().replace(/[^a-zA-Z0-9_-]/g,"");
 const button=useRef<HTMLButtonElement>(null),svg=useRef<SVGSVGElement>(null);
 const {motion,gates}=useVisualExperience();
 useEffect(()=>{const graphic=svg.current;return()=>graphic?.getAnimations().forEach(animation=>animation.cancel());},[motion,gates.liquidFooter]);
 return <footer className="word-footer">
  <button ref={button} className="footer-word" type="button" data-rf-liquid={gates.liquidFooter?"full":"simple"} onClick={()=>{
   if(gates.liquidFooter||!motion)return;
   svg.current?.getAnimations().forEach(animation=>animation.cancel());
   svg.current?.animate([{filter:"brightness(1.35)"},{filter:"brightness(1)"}],{duration:190,easing:"ease-out"});
  }} aria-label="Roforge, ativar onda de brilho">
   <svg ref={svg} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
    <defs><linearGradient id={id+"-heat"} gradientUnits="userSpaceOnUse" x1="0" y1="77" x2="0" y2="-75">
     <stop offset="0" stopColor="#ff6a1f"/><stop offset=".3" stopColor="#ffc15a"/><stop offset="1" stopColor="#ffe2aa"/>
    </linearGradient>
     <filter id={id+"-shock"} x="-80%" y="-35%" width="260%" height="170%">
      <feGaussianBlur stdDeviation="8"/>
     </filter>
    </defs>
    {glyphMetrics.map((g,i)=><g key={i} className="rf-glyph" data-x={g.x} transform={`translate(${g.x} ${baseline})`}>
     <defs><clipPath id={id+"-glyph-"+i}><path d={g.path}/></clipPath></defs>
     <path className="rf-shock-glow" d={g.path} fill="none" stroke="#ff6a1f" strokeWidth="5" filter={`url(#${id}-shock)`} opacity="0"/>
     <path className="rf-liquid-fill" d={quietPath(g.width)} clipPath={`url(#${id}-glyph-${i})`} fill={`url(#${id}-heat)`}/>
     <path d={g.path} fill="none" stroke="#ff6a1f" strokeWidth="1" vectorEffect="non-scaling-stroke"/>
    </g>)}
   </svg>
  </button>
  {gates.liquidFooter&&<Suspense fallback={null}><Visual button={button} svg={svg}/></Suspense>}
  <p><span>© 2026 Roforge</span><a href={top}>Voltar ao topo ↑</a></p>
 </footer>;
}
