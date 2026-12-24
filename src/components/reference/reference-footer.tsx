"use client";
import {useEffect,useId,useRef} from "react";
import {outlines} from "./footer-outlines";
import {referenceFeedback,referenceMotion} from "@/lib/reference-feedback";

let cursor=4;
const glyphMetrics=outlines.map(g=>{const x=cursor+g.width/2;cursor+=g.width+7;return {...g,x};});
const width=cursor-3;
export function ReferenceFooter({home=false}:{home?:boolean}){
 const id="rf-footer-"+useId().replace(/[^a-zA-Z0-9_-]/g,"");
 const button=useRef<HTMLButtonElement>(null),svg=useRef<SVGSVGElement>(null);
 const motion=useRef({visible:false,frame:0,hover:false,x:0,y:0,hit:-1,at:0,last:0,p:Array(7).fill(0) as number[]});
 useEffect(()=>{
  const el=button.current,graphic=svg.current,m=motion.current;if(!el||!graphic)return;
  const glyphs=Array.from(graphic.querySelectorAll<SVGGElement>(".rf-glyph"));
  const stops=Array.from(graphic.querySelectorAll<SVGStopElement>(".rf-heat-stop"));
  const embers=new Set<Animation>();
  function ember(x:number,y:number,big:boolean){
   if(!referenceMotion())return;
   const dot=document.createElement("i");dot.className="footer-ember";dot.style.left=x+"px";dot.style.top=y+"px";document.body.appendChild(dot);
   const dx=(Math.random()-.5)*(big?240:60),dy=-(big?80+Math.random()*220:60+Math.random()*120);
   const a=dot.animate([{transform:"translate(0,0) scale(1)",opacity:1},{transform:`translate(${dx}px,${dy}px) scale(0)`,opacity:0}],{duration:(big?.8+Math.random()*.8:1.2+Math.random())*1000,easing:"cubic-bezier(.33,1,.68,1)"});
   embers.add(a);const clean=()=>{dot.remove();embers.delete(a);};a.onfinish=clean;a.oncancel=clean;
  }
  const draw=(now:number)=>{
   if(!m.visible){m.frame=0;m.last=0;return;}
   const elapsed=now-(m.last||now-16);m.last=now;
   glyphs.forEach((g,i)=>{
    const r=g.getBoundingClientRect(),dx=m.x-r.left-r.width/2,dy=m.y-r.top-r.height/2;
    const target=m.hover?Math.max(0,1-Math.hypot(dx,dy)/(r.width*1.4)):0;
    m.p[i]+=(target-m.p[i])*(1-Math.exp(-Math.min(50,elapsed)/140));

    const t=(now-m.at-Math.abs(i-m.hit)*65)/1000;
    const smooth=(v:number)=>{const q=Math.max(0,Math.min(1,v));return q*q*q*(q*(q*6-15)+10);};
    let shock=0,b=0;
    if(m.hit>=0&&t>0){
     const q=Math.min(1,t/1.35),direction=Math.sign(i-m.hit);
     shock=direction*23*Math.pow(Math.sin(Math.PI*q),2)*(1-q*.55);
     b=smooth(t/.32)*(1-smooth((t-.32)/1.8));
    }
    const p=m.p[i],heat=.18-.14*Math.cos(now/4500*Math.PI*2+i*.55/4.5*Math.PI*2);
    const base=Number(g.dataset.x);
    g.setAttribute("transform",`translate(${base+shock} 113) scale(${1+p*.1})`);
    const amount=Math.min(1,Math.pow(Math.pow(heat,8)+Math.pow(p,8)+Math.pow(b,8),1/8));
    const stop=stops[i*2],end=stops[i*2+1];
    stop?.setAttribute("offset",Math.max(0,amount-.08).toString());
    end?.setAttribute("offset",amount.toString());
    g.style.filter=`drop-shadow(0 0 ${Math.max(p,b)*32}px #ff6a1fcc)`;
   });
   m.frame=requestAnimationFrame(draw);
  };
  const observer=new IntersectionObserver(es=>{
   m.visible=es[0].isIntersecting;
   if(m.visible&&!m.frame&&referenceMotion())m.frame=requestAnimationFrame(draw);
   if(!m.visible){cancelAnimationFrame(m.frame);m.frame=0;}
  });observer.observe(el);
  const interval=window.setInterval(()=>{
   if(!m.visible||!referenceMotion())return;
   const g=glyphs[Math.floor(Math.random()*glyphs.length)];if(!g)return;
   const r=g.getBoundingClientRect();ember(r.left+Math.random()*r.width,r.top+r.height*.7,false);
  },380);
  const move=(e:PointerEvent)=>{m.x=e.clientX;m.y=e.clientY;m.hover=true;};
  const leave=()=>{m.hover=false;};
  const press=(e:PointerEvent)=>{
   referenceFeedback("footer");move(e);if(!referenceMotion())return;
   let best=Infinity;m.hit=0;glyphs.forEach((g,i)=>{const r=g.getBoundingClientRect(),d=Math.abs(e.clientX-r.left-r.width/2);if(d<best){best=d;m.hit=i;}});
   m.at=performance.now();for(let i=0;i<36;i++)ember(e.clientX,e.clientY,true);
  };
  el.addEventListener("pointermove",move);el.addEventListener("pointerleave",leave);el.addEventListener("pointerdown",press);
  const click=(e:MouseEvent)=>{if(e.detail===0){const r=el.getBoundingClientRect();press({clientX:r.left+r.width/2,clientY:r.top+r.height/2} as PointerEvent);}};
  el.addEventListener("click",click);
  return()=>{observer.disconnect();clearInterval(interval);cancelAnimationFrame(m.frame);m.frame=0;embers.forEach(a=>a.cancel());el.removeEventListener("pointermove",move);el.removeEventListener("pointerleave",leave);el.removeEventListener("pointerdown",press);el.removeEventListener("click",click);};
 },[]);
 return <footer className="word-footer">
  <button ref={button} className="footer-word" type="button" aria-label="Roforge, ativar brilho">
   <svg ref={svg} viewBox={`0 0 ${width} 235`} aria-hidden="true">
    {glyphMetrics.map((g,i)=><g key={i} className="rf-glyph" data-x={g.x} transform={`translate(${g.x} 113)`}>
     <defs><linearGradient id={id+"-heat-"+i} x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stopColor="#ff6a1f"/><stop className="rf-heat-stop" offset=".04" stopColor="#ffc15a"/>
      <stop className="rf-heat-stop" offset=".12" stopColor="#ffc15a" stopOpacity="0"/>
     </linearGradient></defs>
     <path d={g.path} fill={"url(#"+id+"-heat-"+i+")"} fillRule="nonzero" stroke="#ff6a1f" strokeWidth="1" vectorEffect="non-scaling-stroke"/>
    </g>)}
   </svg>
  </button>
  <p><span>© 2026 Roforge</span><a href={home?"#topo":"#top"}>Voltar ao topo ↑</a></p>
 </footer>;
}
