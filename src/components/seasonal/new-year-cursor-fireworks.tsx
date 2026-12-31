"use client";
import {useEffect,type RefObject} from "react";
import type {NewYearAudioController} from "./new-year-audio";
import {createFireworkPicker,fireworkFlightPoint,makeFireworkFlight,type FireworkFlight} from "./new-year-firework-flight";
import styles from "./new-year-scene.module.css";

type Session={controller:NewYearAudioController;lease:number;now:()=>number};
type Props={
 root:RefObject<HTMLElement|null>;
 audio:RefObject<Session|null>;
 animated:boolean;
 ambient:boolean;
 preview:boolean;
};
type Spark={x:number;y:number;vx:number;vy:number;born:number;life:number;size:number;hue:number};
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
export function isFireworkTap(start:{x:number;y:number;at:number;travel:number},end:{x:number;y:number;at:number}){
 return end.at-start.at<=750&&start.travel<=10&&Math.hypot(end.x-start.x,end.y-start.y)<=10;
}

/** The cursor overlay is intentionally separate from the occluded sky:
 * a tap on a card can launch a rocket without changing the card's geometry,
 * hit testing, focus or scroll. It sleeps completely between interactions. */
export function NewYearCursorFireworks({root,audio,animated,ambient,preview}:Props){
 useEffect(()=>{
  const host=root.current;if(!host)return;
  const canvas=document.createElement("canvas");
  canvas.className=styles.cursorFireworks;
  canvas.dataset.newYearCursorFireworks="true";
  if(preview)canvas.dataset.preview="true";
  canvas.setAttribute("aria-hidden","true");
  const ctx=canvas.getContext("2d",{alpha:true,desynchronized:true});if(!ctx)return;
  document.body.appendChild(canvas);
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  const pick=createFireworkPicker();
  const flights:FireworkFlight[]=[],sparks:Spark[]=[];
  const timers=new Set<number>();
  let width=0,height=0,raf=0,dead=false,flashTimer=0;
  let gesture:{id:number;x:number;y:number;at:number;travel:number}|null=null;
  const motion=()=>animated&&!reduced.matches;
  const clear=()=>{
   if(raf)cancelAnimationFrame(raf);raf=0;
   for(const id of timers)window.clearTimeout(id);timers.clear();
   if(flashTimer)window.clearTimeout(flashTimer);flashTimer=0;
   flights.length=0;sparks.length=0;gesture=null;
   ctx.clearRect(0,0,width,height);
  };
  const resize=()=>{
   width=window.innerWidth;height=window.innerHeight;
   const dpr=Math.min(window.devicePixelRatio||1,1.75,Math.sqrt(2100000/Math.max(1,width*height)));
   canvas.width=Math.max(1,Math.round(width*dpr));canvas.height=Math.max(1,Math.round(height*dpr));
   ctx.setTransform(dpr,0,0,dpr,0,0);
  };
  const burst=(f:FireworkFlight,at:number)=>{
   const session=audio.current;
   if(session)session.controller.interactionBurst(pick.burst(),clamp(2*f.endX/Math.max(1,width)-1,-1,1),session.lease);
   const count=width<600?38:56;
   for(let i=0;i<count;i++){
    const a=2*Math.PI*(i/count)+(Math.random()-.5)*.12,v=55+Math.random()**.65*145;
    sparks.push({x:f.endX,y:f.endY,vx:Math.cos(a)*v,vy:Math.sin(a)*v,
     born:at,life:1.0+Math.random()*.95,size:.75+Math.random()*1.35,hue:f.hue+(Math.random()-.5)*13});
   }
   if(sparks.length>360)sparks.splice(0,sparks.length-360);
  };
  const draw=(now:number)=>{
   raf=0;if(dead||document.hidden)return;
   ctx.clearRect(0,0,width,height);
   ctx.save();ctx.globalCompositeOperation="lighter";
   for(let i=flights.length-1;i>=0;i--){
    const f=flights[i],t=(now-f.started)/(f.duration*1000);
    if(t>=1){flights.splice(i,1);burst(f,now);continue;}
    const p=fireworkFlightPoint(f,Math.max(0,t));
    // Draw a curved, tapered trail along the actual trajectory.
    for(let j=10;j>=1;j--){
     const a=fireworkFlightPoint(f,Math.max(0,t-j*.014)),b=fireworkFlightPoint(f,Math.max(0,t-(j-1)*.014));
     ctx.strokeStyle="hsla("+f.hue+",96%,72%,"+(.75*(1-j/12))+")";
     ctx.lineWidth=1+(10-j)*.17;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
    }
    ctx.fillStyle="hsla("+f.hue+",100%,87%,.95)";
    ctx.beginPath();ctx.arc(p.x,p.y,2.4,0,Math.PI*2);ctx.fill();
   }
   for(let i=sparks.length-1;i>=0;i--){
    const s=sparks[i],age=(now-s.born)/1000;
    if(age>s.life){sparks.splice(i,1);continue;}
    const travel=(1-Math.exp(-age*1.6))/1.6,x=s.x+s.vx*travel,y=s.y+s.vy*travel+39*age*age;
    const fade=(1-age/s.life)**1.5,trail=.035+.065*fade;
    ctx.strokeStyle="hsla("+s.hue+",94%,73%,"+(fade*.88)+")";ctx.lineWidth=s.size;
    ctx.beginPath();ctx.moveTo(x-s.vx*trail,y-s.vy*trail);ctx.lineTo(x,y);ctx.stroke();
    ctx.fillStyle="hsla("+s.hue+",96%,88%,"+fade+")";
    ctx.beginPath();ctx.arc(x,y,s.size*.5,0,Math.PI*2);ctx.fill();
   }
   ctx.restore();
   if(flights.length||sparks.length)raf=requestAnimationFrame(draw);
  };
  const start=(x:number,y:number,event:Event)=>{
   if(dead||document.hidden||!event.isTrusted||!width||!height)return;
   const rect=host.getBoundingClientRect();
   if(x<rect.left||x>rect.right||y<rect.top||y>rect.bottom)return;
   const f=makeFireworkFlight(x,y,width,height,performance.now(),{launch:pick.launch(),burst:-1});
   const session=audio.current;
   if(session)session.controller.interactionLaunch(event,f.choice.launch,clamp(2*x/width-1,-1,1),f.duration,session.lease);
   if(!motion()){
    // A static star, no travelling rocket or particles, for reduced motion.
    ctx.clearRect(0,0,width,height);
    ctx.strokeStyle="hsla("+f.hue+",85%,58%,.85)";ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(x,y,13,0,Math.PI*2);ctx.stroke();
    for(let i=0;i<8;i++){
     const a=i*Math.PI/4;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*5,y+Math.sin(a)*5);
     ctx.lineTo(x+Math.cos(a)*20,y+Math.sin(a)*20);ctx.stroke();
    }
    if(flashTimer)window.clearTimeout(flashTimer);
    flashTimer=window.setTimeout(()=>{ctx.clearRect(0,0,width,height);flashTimer=0;},450);
    const id=window.setTimeout(()=>{
     timers.delete(id);const s=audio.current;
     if(!dead&&!document.hidden&&s)s.controller.interactionBurst(pick.burst(),clamp(2*x/width-1,-1,1),s.lease);
    },300);timers.add(id);return;
   }
   if(flights.length>=8)flights.shift();
   flights.push(f);if(!raf)raf=requestAnimationFrame(draw);
  };
  const down=(e:PointerEvent)=>{
   if(e.button!==0||!e.isPrimary||document.hidden)return;
   if(!ambient&&(!(e.target instanceof Node)||!host.contains(e.target)))return;
   gesture={id:e.pointerId,x:e.clientX,y:e.clientY,at:performance.now(),travel:0};
  };
  const move=(e:PointerEvent)=>{
   if(gesture?.id===e.pointerId)gesture.travel=Math.max(gesture.travel,Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y));
  };
  const up=(e:PointerEvent)=>{
   if(gesture?.id!==e.pointerId)return;
   const g=gesture;gesture=null;
   if(isFireworkTap(g,{x:e.clientX,y:e.clientY,at:performance.now()}))start(e.clientX,e.clientY,e);
  };
  const cancel=()=>{gesture=null;};
  const key=(e:KeyboardEvent)=>{
   if(e.repeat||(e.key!=="Enter"&&e.key!==" ")||!(e.target instanceof Element))return;
   const target=e.target.closest("[data-new-year-pulse],[data-new-year-clock]");
   if(!target||(!ambient&&!host.contains(target)))return;
   const r=target.getBoundingClientRect();start(r.left+r.width/2,r.top+r.height/2,e);
  };
  const visibility=()=>{if(document.hidden)clear();};
  const motionChange=()=>clear();
  resize();
  window.addEventListener("resize",resize,{passive:true});
  window.addEventListener("pointerdown",down,{capture:true,passive:true});
  window.addEventListener("pointermove",move,{capture:true,passive:true});
  window.addEventListener("pointerup",up,{capture:true,passive:true});
  window.addEventListener("pointercancel",cancel,{capture:true,passive:true});
  window.addEventListener("keydown",key,true);
  document.addEventListener("visibilitychange",visibility);reduced.addEventListener("change",motionChange);
  return ()=>{
   dead=true;clear();canvas.remove();
   window.removeEventListener("resize",resize);
   window.removeEventListener("pointerdown",down,true);window.removeEventListener("pointermove",move,true);
   window.removeEventListener("pointerup",up,true);window.removeEventListener("pointercancel",cancel,true);
   window.removeEventListener("keydown",key,true);document.removeEventListener("visibilitychange",visibility);
   reduced.removeEventListener("change",motionChange);
  };
 },[root,audio,animated,ambient,preview]);
 return null;
}
