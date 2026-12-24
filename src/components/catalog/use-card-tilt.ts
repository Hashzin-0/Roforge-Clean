import {useEffect,useRef,type PointerEvent as ReactPointerEvent} from "react";

/** Spring-driven pointer lighting. Geometry is read from the untransformed wrapper. */
export function useCardTilt(limit=7){
 const ref=useRef<HTMLElement>(null);
 const state=useRef({x:0,y:0,gx:50,gy:50,p:0,tx:0,ty:0,tgx:50,tgy:50,tp:0,vx:0,vy:0,frame:0});
 useEffect(()=>{
  const el=ref.current;if(!el)return;
  const reset=()=>{
   const s=state.current;cancelAnimationFrame(s.frame);s.frame=0;
   Object.assign(s,{x:0,y:0,p:0,tx:0,ty:0,tp:0,vx:0,vy:0});
   for(const key of ["--rf-rx","--rf-ry","--rf-glint-x","--rf-glint-y","--rf-holo-strength"])el.style.removeProperty(key);
  };
  el.addEventListener("rf-flight-lock",reset);
  return()=>{reset();el.removeEventListener("rf-flight-lock",reset);};
 },[]);
 function tick(){
  const el=ref.current,s=state.current;if(!el)return;
  s.vx=(s.vx+(s.tx-s.x)*.16)*.70;s.vy=(s.vy+(s.ty-s.y)*.16)*.70;
  s.x+=s.vx;s.y+=s.vy;s.gx+=(s.tgx-s.gx)*.24;s.gy+=(s.tgy-s.gy)*.24;s.p+=(s.tp-s.p)*.2;
  const style=el.style;
  style.setProperty("--rf-rx",s.x.toFixed(3)+"deg");style.setProperty("--rf-ry",s.y.toFixed(3)+"deg");
  style.setProperty("--rf-glint-x",s.gx.toFixed(2)+"%");style.setProperty("--rf-glint-y",s.gy.toFixed(2)+"%");
  style.setProperty("--rf-holo-strength",s.p.toFixed(3));
  if(Math.abs(s.tx-s.x)+Math.abs(s.ty-s.y)+Math.abs(s.vx)+Math.abs(s.vy)+Math.abs(s.tgx-s.gx)+Math.abs(s.tgy-s.gy)+Math.abs(s.tp-s.p)>.025)
   s.frame=requestAnimationFrame(tick);
  else {s.frame=0;if(!s.tp){style.removeProperty("--rf-rx");style.removeProperty("--rf-ry");style.removeProperty("--rf-holo-strength");}}
 }
 function start(){const s=state.current;if(!s.frame)s.frame=requestAnimationFrame(tick);}
 function move(e:ReactPointerEvent<HTMLElement>){
  if(e.pointerType!=="mouse"||matchMedia("(prefers-reduced-motion: reduce)").matches||document.documentElement.dataset.motion==="off")return;
  const el=ref.current;if(!el||el.dataset.flight==="true")return;
  const bounds=(el.parentElement?.classList.contains("demo-card-wrap")?el.parentElement:el).getBoundingClientRect();
  const x=Math.max(0,Math.min(1,(e.clientX-bounds.left)/bounds.width)),y=Math.max(0,Math.min(1,(e.clientY-bounds.top)/bounds.height));
  const s=state.current;s.tx=(.5-y)*limit;s.ty=(x-.5)*limit*1.35;s.tgx=x*100;s.tgy=y*100;s.tp=1;start();
 }
 function leave(){const s=state.current;s.tx=0;s.ty=0;s.tp=0;start();}
 return {ref,move,leave};
}
