"use client";

import {useEffect,useId,useRef} from "react";
import "./reference-footer.css";
import {outlines} from "./footer-outlines";
import {referenceFeedback,referenceMotion} from "@/lib/reference-feedback";
import {FOOTER_FILL_BOTTOM,FOOTER_PULSE_MS,FOOTER_SHOCK_MS,footerLiquidHeight,footerShockwave,pushFooterPulse,type FooterContact,type FooterPulse,type FooterShock} from "@/lib/footer-liquid-wave";

let cursor=4;
const glyphMetrics=outlines.map(g=>{const x=cursor+g.width/2;cursor+=g.width+7;return {...g,x};});
const width=cursor-3, height=235, baseline=113;
const quietPath=(w:number)=>`M${-w/2} 66H${w/2}V80H${-w/2}Z`;

export function ReferenceFooter({top="#top"}:{top?:string}){
 const id="rf-footer-"+useId().replace(/[^a-zA-Z0-9_-]/g,"");
 const button=useRef<HTMLButtonElement>(null),svg=useRef<SVGSVGElement>(null);
 useEffect(()=>{
  const el=button.current,graphic=svg.current;
  if(!el||!graphic)return;
  const glyphs=[...graphic.querySelectorAll<SVGGElement>(".rf-glyph")];
  const fills=[...graphic.querySelectorAll<SVGPathElement>(".rf-liquid-fill")];
  const glows=[...graphic.querySelectorAll<SVGPathElement>(".rf-shock-glow")];
  const embers=new Set<Animation>();
  let visible=false,frame=0,last=0;
  let pulses:FooterPulse[]=[];
  let shocks:FooterShock[]=[];
  let next:FooterContact|undefined;
  const contact:FooterContact={x:width/2,y:0,strength:0};
  function ember(x:number,y:number,big:boolean){
   if(!referenceMotion()||embers.size>=75)return;
   const dot=document.createElement("i");dot.className="footer-ember";dot.style.left=x+"px";dot.style.top=y+"px";document.body.appendChild(dot);
   const dx=(Math.random()-.5)*(big?185:50),dy=-(big?55+Math.random()*185:40+Math.random()*90);
   const a=dot.animate([{transform:"translate(0,0) scale(1)",opacity:1},{transform:`translate(${dx}px,${dy}px) scale(0)`,opacity:0}],{duration:(big?.55+Math.random()*.72:.7+Math.random()*.65)*1000,easing:"cubic-bezier(.33,1,.68,1)"});
   embers.add(a);const clean=()=>{dot.remove();embers.delete(a);};a.onfinish=clean;a.oncancel=clean;
  }
  function draw(now:number){
   if(!visible||!referenceMotion()){
    frame=0;last=0;pulses=[];shocks=[];
    fills.forEach((path,i)=>path.setAttribute("d",quietPath(glyphMetrics[i].width)));
    glyphs.forEach((glyph,i)=>glyph.setAttribute("transform",`translate(${glyphMetrics[i].x} ${baseline})`));
    glows.forEach(glow=>glow.setAttribute("opacity","0"));
    return;
   }
   const dt=Math.min(45,now-(last||now-16));last=now;
   const blend=1-Math.exp(-dt/62);
   if(next){
    contact.x+=(next.x-contact.x)*blend;
    contact.y+=(next.y-contact.y)*blend;
   }
   contact.strength+=((next?1:0)-contact.strength)*blend;
   pulses=pulses.filter(p=>now-p.at<FOOTER_PULSE_MS);
   shocks=shocks.filter(p=>now-p.at<FOOTER_SHOCK_MS);
   glyphMetrics.forEach((glyph,i)=>{
    const shock=footerShockwave(i,now,shocks);
    glyphs[i]?.setAttribute("transform",`translate(${(glyph.x+shock.offset).toFixed(2)} ${baseline})`);
    glows[i]?.setAttribute("opacity",shock.glow.toFixed(3));
    let d="";
    for(let j=0;j<=16;j++){
     const u=glyph.width*(j/16-.5);
     const y=FOOTER_FILL_BOTTOM-footerLiquidHeight(glyph.x+u,now,pulses,contact,width);
     d+=(j?"L":"M")+u.toFixed(1)+" "+y.toFixed(1);
    }
    fills[i]?.setAttribute("d",d+`L${glyph.width/2} 80H${-glyph.width/2}Z`);
   });
   frame=requestAnimationFrame(draw);
  }
  const wake=()=>{if(visible&&!frame&&referenceMotion())frame=requestAnimationFrame(draw);};
  const observer=new IntersectionObserver(entries=>{
   visible=entries[0].isIntersecting;
   if(visible)wake();
   else{cancelAnimationFrame(frame);frame=0;last=0;}
  });
  observer.observe(el);
  const coords=(clientX:number,clientY:number)=>{
   const r=graphic.getBoundingClientRect();
   return {x:Math.max(0,Math.min(width,(clientX-r.left)*width/Math.max(1,r.width))),y:(clientY-r.top)*height/Math.max(1,r.height)-baseline,strength:1};
  };
  let touch: {id:number;x:number;y:number;dragged:boolean}|undefined;
  let handledTouch: {at:number;x:number;y:number}|undefined;
  const move=(e:PointerEvent)=>{
   if(touch?.id===e.pointerId&&Math.hypot(e.clientX-touch.x,e.clientY-touch.y)>12)touch.dragged=true;
   const p=coords(e.clientX,e.clientY);
   if(contact.strength<.02){contact.x=p.x;contact.y=p.y;}
   next=p;wake();
  };
  const down=(e:PointerEvent)=>{
   if(e.pointerType==="mouse")handledTouch=undefined;
   else if(referenceMotion()){
    touch={id:e.pointerId,x:e.clientX,y:e.clientY,dragged:false};
    el.setPointerCapture(e.pointerId);
   }
   move(e);
  };
  const leave=()=>{next=undefined;};
  const fire=(x:number,y:number)=>{
   referenceFeedback("footer");
   if(!referenceMotion())return;
   const location=coords(x,y).x,at=performance.now();
   pulses=pushFooterPulse(pulses,{x:location,at});
   let hit=0;
   for(let i=1;i<glyphMetrics.length;i++)if(Math.abs(glyphMetrics[i].x-location)<Math.abs(glyphMetrics[hit].x-location))hit=i;
   shocks=[...shocks.filter(p=>at-p.at<FOOTER_SHOCK_MS).slice(-15),{hit,at}];
   for(let i=0;i<12;i++)ember(x,y,true);
   wake();
  };
  const up=(e:PointerEvent)=>{
   if(e.pointerType==="mouse")return;
   if(touch?.id===e.pointerId){
    const suppress=e.type==="pointercancel"||touch.dragged||Math.hypot(e.clientX-touch.x,e.clientY-touch.y)>12;
    // Captured taps fire on release; the compatibility click must not fire again.
    handledTouch={at:performance.now(),x:e.clientX,y:e.clientY};
    if(!suppress)fire(e.clientX,e.clientY);
    touch=undefined;
   }
   leave();
  };
  const click=(e:MouseEvent)=>{
   if(e.detail!==0){
    const pointerType=(e as PointerEvent).pointerType;
    if(handledTouch&&performance.now()-handledTouch.at<800&&
     (pointerType?pointerType!=="mouse":Math.hypot(e.clientX-handledTouch.x,e.clientY-handledTouch.y)<=16))return;
   }
   const r=graphic.getBoundingClientRect();
   fire(e.detail===0?r.left+r.width/2:e.clientX,e.detail===0?r.top+r.height/2:e.clientY);
  };
  const interval=window.setInterval(()=>{
   if(!visible||!referenceMotion())return;
   const r=graphic.getBoundingClientRect();ember(r.left+Math.random()*r.width,r.top+r.height*.73,false);
  },560);
  el.addEventListener("pointermove",move);el.addEventListener("pointerdown",down);
  el.addEventListener("pointerleave",leave);el.addEventListener("pointercancel",up);el.addEventListener("pointerup",up);
  el.addEventListener("click",click);window.addEventListener("roforge-visual-preferences",wake);
  const media=matchMedia("(prefers-reduced-motion: reduce)");media.addEventListener("change",wake);
  return()=>{
   observer.disconnect();clearInterval(interval);cancelAnimationFrame(frame);embers.forEach(a=>a.cancel());
   el.removeEventListener("pointermove",move);el.removeEventListener("pointerdown",down);
   el.removeEventListener("pointerleave",leave);el.removeEventListener("pointercancel",up);el.removeEventListener("pointerup",up);
   el.removeEventListener("click",click);window.removeEventListener("roforge-visual-preferences",wake);media.removeEventListener("change",wake);
  };
 },[]);
 return <footer className="word-footer">
  <button ref={button} className="footer-word" type="button" aria-label="Roforge, ativar onda de brilho">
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
  <p><span>© 2026 Roforge</span><a href={top}>Voltar ao topo ↑</a></p>
 </footer>;
}
