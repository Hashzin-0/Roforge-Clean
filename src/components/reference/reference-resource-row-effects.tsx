"use client";
import Link from "next/link";
import {useEffect,useId,useRef,useState,type CSSProperties,type ReactNode} from "react";
import {MorphArrow} from "./morph-arrow";
import {Slingshot} from "@/components/ui/Slingshot";
import {ElasticLabel} from "@/components/ui/elastic-label";
import {referenceFeedback,referenceMotion} from "@/lib/reference-feedback";
export function ReferenceResourceRowEffects({href,index,title,description,children=<MorphArrow/>,slingshot=false}:{href:string;index:number;title:string;description:string;children?:ReactNode;slingshot?:boolean}){
 const id="goo-"+useId().replace(/[^a-zA-Z0-9_-]/g,"");
 const row=useRef<HTMLAnchorElement>(null),wave=useRef<SVGPathElement>(null),ink=useRef<SVGPathElement>(null),bubbles=useRef<HTMLDivElement>(null);
 const state=useRef({level:0,target:0,focus:.5,phase:0,frame:0,last:0,spawn:0,timer:0,nav:false,touch:false,particles:new Set<Animation>()});
 const [engaged,setEngaged]=useState(false);
 const color=["#ff6a1f","#ffc15a","#8fb8c9"][index%3];
 useEffect(()=>()=>{const s=state.current;cancelAnimationFrame(s.frame);clearTimeout(s.timer);s.particles.forEach(a=>a.cancel());},[]);
 function surface(u:number){
  const s=state.current,l=Math.min(1,Math.max(0,s.level)),strength=Math.sin(Math.PI*l);
  return 108-l*130+Math.sin((u-s.focus)*Math.PI*2.4+s.phase)*26*strength-Math.exp(-Math.pow((u-s.focus)*4,2))*26*strength;
 }
 function bubble(u:number){
  const el=bubbles.current,s=state.current;if(!el||s.particles.size>=55)return;
  const b=el.getBoundingClientRect(),size=8+Math.random()*19,dot=document.createElement("i");
  dot.className="liquid-bubble";dot.style.width=dot.style.height=size+"px";
  const surfaceY=Math.max(0,Math.min(100,surface(u)))*b.height/100;
  dot.style.left=(u*b.width-size/2)+"px";dot.style.top=(surfaceY-size*.25)+"px";el.appendChild(dot);
  const dx=Math.random()*38-19,dy=35+Math.random()*65;
  const a=dot.animate([{transform:"scale(0)",opacity:1},{transform:`translate(${dx*.15}px,${-dy*.2}px) scale(1)`,opacity:1,offset:.25},{transform:`translate(${dx*.7}px,${-dy*.75}px) scale(.9)`,opacity:1,offset:.78},{transform:`translate(${dx}px,${-dy}px) scale(1.65)`,opacity:0}],{duration:420+Math.random()*380,easing:"linear"});
  s.particles.add(a);const clean=()=>{dot.remove();s.particles.delete(a);};a.onfinish=clean;a.oncancel=clean;
 }
 function draw(now:number){
  const s=state.current,dt=Math.min(40,now-(s.last||now-16));s.last=now;
  s.level=referenceMotion()?s.level+(s.target-s.level)*(1-Math.exp(-dt/155)):s.target;
  if(Math.abs(s.level-s.target)<.001)s.level=s.target;
  s.phase+=dt*.0033;
  let d="",clip="";for(let i=0;i<=48;i++){const u=i/48,y=surface(u);d+=(i?" L":"M")+(u*1000)+" "+y;clip+=(i?" L":"M")+u+" "+y/100;}
  ink.current?.setAttribute("d",clip+" L1 1.12 L0 1.12 Z");
  wave.current?.setAttribute("d",d+" L1000 112 L0 112 Z");
  const el=row.current;
  if(el){
   el.style.setProperty("--fill-scale",String(1+s.level*.025));
   el.classList.toggle("filled",s.level>.82);
  }
  if(referenceMotion()&&s.level>.03&&s.target>0&&now-s.spawn>65){s.spawn=now;bubble(Math.random());bubble(Math.random());}
  if(s.level!==s.target||s.target>0&&referenceMotion())s.frame=requestAnimationFrame(draw);
  else {s.frame=0;s.last=0;}
 }
 function set(target:number,x?:number){
  const s=state.current;s.target=target;if(x!==undefined)s.focus=x;
  row.current?.classList.toggle("engaged",target>0);
  setEngaged(target>0);
  if(!s.frame)s.frame=requestAnimationFrame(draw);
 }
 function position(x:number){const b=row.current!.getBoundingClientRect();return Math.max(0,Math.min(1,(x-b.left)/b.width));}
 function release(){
  const s=state.current;if(!s.touch)return;s.touch=false;clearTimeout(s.timer);
  s.timer=window.setTimeout(()=>{if(!s.nav)set(0);},1100);
 }
 const content=(mirror:boolean)=><>
  <small className="resource-index"><span className="resource-index-base">0{index+1}</span><span className="resource-index-brush" aria-hidden="true">0{index+1}</span></small>
  <div className="resource-copy">
   <h3 className="resource-title"><span className="resource-title-base">{title}</span><span className="resource-title-brush" aria-hidden="true">{title}</span></h3>
   <p><ElasticLabel heading row active={engaged}>{description}</ElasticLabel></p>
  </div>
  {slingshot?<span className="ar"><Slingshot mirror={mirror}>{children}</Slingshot></span>:children}
 </>;
 return <Link ref={row} href={href} className="row resource-row" style={{"--resource-color":color} as CSSProperties}
  onPointerEnter={e=>{if(e.pointerType==="mouse"&&matchMedia("(hover:hover)").matches)set(1,position(e.clientX));}}
  onPointerMove={e=>{if((e.pointerType==="mouse"&&matchMedia("(hover:hover)").matches)||state.current.touch)set(1,position(e.clientX));}}
  onPointerLeave={e=>{if(e.pointerType==="mouse"&&!state.current.nav)set(0);else release();}}
  onPointerDown={e=>{const s=state.current;clearTimeout(s.timer);s.touch=e.pointerType!=="mouse";set(1,position(e.clientX));referenceFeedback("select");}}
  onPointerUp={release} onPointerCancel={release}
  onContextMenu={e=>{if(!matchMedia("(hover:hover)").matches)e.preventDefault();}}
  onFocus={e=>{if(e.currentTarget.matches(":focus-visible"))set(1);}}
  onBlur={()=>{if(!state.current.nav&&!state.current.touch)set(0);}}
  onClick={e=>{
   const el=e.currentTarget,s=state.current;
   if(s.nav){s.nav=false;set(0);return;}
   if(e.detail!==0&&!matchMedia("(hover:hover)").matches&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&referenceMotion()){
    e.preventDefault();clearTimeout(s.timer);s.nav=true;set(1);s.timer=window.setTimeout(()=>{el.click();},1050);
   }
  }}>
  <span className="resource-fill" aria-hidden="true"><svg viewBox="0 0 1000 100" preserveAspectRatio="none"><path ref={wave}/></svg></span>
  <svg width="0" height="0" className="goo-defs" aria-hidden="true"><defs><clipPath id={id+"-ink"} clipPathUnits="objectBoundingBox"><path ref={ink}/></clipPath><filter id={id} x="-30%" y="-100%" width="160%" height="300%"><feGaussianBlur stdDeviation="3"/><feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 18 -7"/></filter></defs></svg>
  <div ref={bubbles} className="liquid-bubbles" style={{filter:`url(#${id})`}} aria-hidden="true"/>
  {content(false)}
  <div className="resource-ink" aria-hidden="true" style={{clipPath:`url(#${id}-ink)`}}>{content(true)}</div>
 </Link>;
}
