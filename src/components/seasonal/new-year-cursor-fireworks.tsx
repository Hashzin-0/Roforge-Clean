"use client";
import {useEffect,type RefObject} from "react";
import type {NewYearAudioController} from "./new-year-audio";
import {createFireworkPicker,makeFireworkFlight,fireworkFlightPhase,type FireworkFlight} from "./new-year-firework-flight";
import {pickFireworkComposition,paintFireworkComposition,compositionLightEvents,type FireworkComposition} from "@/lib/firework-composition";
import {browserTimeZone,nextLocalNewYear,zonedCalendar} from "@/lib/utc-clock";
import {emitFireworkLight} from "./new-year-firework-lighting";
import styles from "./new-year-scene.module.css";

type Session={controller:NewYearAudioController;lease:number;now:()=>number};
type Props={
 root:RefObject<HTMLElement|null>;
 audio:RefObject<Session|null>;
 animated:boolean;
 ambient:boolean;
 fullscreen?:boolean;
 preview:boolean;
};
type VisualFlight={flight:FireworkFlight;composition:FireworkComposition;
 lights:ReturnType<typeof compositionLightEvents>;lit:number;played:boolean;radius:number};
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
// Header and hero interactions have no visible room for an ascending tail.
// Use the event target rather than a fixed screen percentage after scrolling.
export function isFireworkTopRegion(target:EventTarget|null,documentY:number){
 return documentY<=64||typeof Element!=="undefined"&&target instanceof Element&&Boolean(target.closest(
  ".site-header, .hero, .site-hero, .studio-hero, .skill-detail-hero, .profile-hero, [data-firework-top]"
 ));
}

export function isFireworkTap(start:{x:number;y:number;at:number;travel:number},end:{x:number;y:number;at:number}){
 return end.at-start.at<=750&&start.travel<=10&&Math.hypot(end.x-start.x,end.y-start.y)<=10;
}

/** The cursor overlay is intentionally separate from the occluded sky:
 * a tap on a card can launch a rocket without changing the card's geometry,
 * hit testing, focus or scroll. It sleeps completely between interactions. */
export function NewYearCursorFireworks({root,audio,animated,ambient,fullscreen=false,preview}:Props){
 useEffect(()=>{
  const host=root.current;if(!host)return;
  const canvas=document.createElement("canvas");
  canvas.className=styles.cursorFireworks;
  canvas.dataset.newYearCursorFireworks="true";
  if(preview)canvas.dataset.preview="true";
  canvas.setAttribute("aria-hidden","true");
  const ctx=canvas.getContext("2d",{alpha:true,desynchronized:true});if(!ctx)return;
  if(fullscreen){canvas.dataset.fullscreen="true";host.appendChild(canvas);}
  else document.body.appendChild(canvas);
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  const pick=createFireworkPicker();
  const flights:VisualFlight[]=[];
  let previous:FireworkComposition|undefined;
  const timers=new Set<number>();
  let width=0,height=0,raf=0,dead=false,flashTimer=0;
  let gesture:{id:number;x:number;y:number;at:number;travel:number}|null=null;
  const motion=()=>animated&&!reduced.matches;
  const clear=()=>{
   if(raf)cancelAnimationFrame(raf);raf=0;
   for(const id of timers)window.clearTimeout(id);timers.clear();
   if(flashTimer)window.clearTimeout(flashTimer);flashTimer=0;
   flights.length=0;gesture=null;
   ctx.clearRect(0,0,width,height);
  };
  const resize=()=>{
   width=window.innerWidth;height=window.innerHeight;
   const dpr=Math.min(window.devicePixelRatio||1,1.75,Math.sqrt(2100000/Math.max(1,width*height)));
   canvas.width=Math.max(1,Math.round(width*dpr));canvas.height=Math.max(1,Math.round(height*dpr));
   ctx.setTransform(dpr,0,0,dpr,0,0);
  };
  const draw=(now:number)=>{
   raf=0;if(dead||document.hidden)return;
   ctx.clearRect(0,0,width,height);
   for(let i=flights.length-1;i>=0;i--){
    const v=flights[i],f=v.flight,{ascent,burst}=fireworkFlightPhase(f,now);
    if(burst>1){flights.splice(i,1);continue;}
    if(burst>=0){
     if(!v.played){
      v.played=true;const s=audio.current;
      if(s)s.controller.interactionBurst(pick.burst(),clamp(2*f.endX/Math.max(1,width)-1,-1,1),s.lease);
     }
     while(v.lit<v.lights.length&&burst>=v.lights[v.lit].at){
      const l=v.lights[v.lit++];emitFireworkLight({x:l.x,y:l.y,color:l.color,energy:l.energy,radius:Math.max(100,l.radius*3.5)});
     }
    }
    paintFireworkComposition(ctx,v.composition,{x:f.endX,y:f.endY,fromX:f.x,fromY:f.y,radius:v.radius,
      ascent,burst:burst<0?-1:clamp(burst,0,1),hideAscent:!f.visibleAscent});
   }
   if(flights.length)raf=requestAnimationFrame(draw);
  };
  const start=(x:number,y:number,event:Event)=>{
   if(dead||document.hidden||!event.isTrusted||!width||!height)return;
   const rect=host.getBoundingClientRect();
   if(x<rect.left||x>rect.right||y<rect.top||y>rect.bottom)return;
   const topRegion=fullscreen?y<=64:isFireworkTopRegion(event.target,window.scrollY+y);
   const f=makeFireworkFlight(x,y,width,height,performance.now(),{launch:pick.launch(),burst:-1},Math.random,topRegion);
   const session=audio.current;
   if(session)session.controller.interactionLaunch(event,f.choice.launch,clamp(2*x/width-1,-1,1),f.duration,session.lease);
   if(!motion()){
    // A static star, no travelling rocket or particles, for reduced motion.
    const id=window.setTimeout(()=>{
     timers.delete(id);const s=audio.current;
     if(dead||document.hidden)return;
     if(s)s.controller.interactionBurst(pick.burst(),clamp(2*x/width-1,-1,1),s.lease);
     ctx.clearRect(0,0,width,height);
     ctx.strokeStyle="hsla("+f.hue+",85%,58%,.85)";ctx.lineWidth=2;
     ctx.beginPath();ctx.arc(x,y,13,0,Math.PI*2);ctx.stroke();
     for(let i=0;i<8;i++){
      const a=i*Math.PI/4;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*5,y+Math.sin(a)*5);
      ctx.lineTo(x+Math.cos(a)*20,y+Math.sin(a)*20);ctx.stroke();
     }
     if(flashTimer)window.clearTimeout(flashTimer);
     flashTimer=window.setTimeout(()=>{ctx.clearRect(0,0,width,height);flashTimer=0;},450);
    },(f.duration+f.apexWait)*1000);timers.add(id);return;
   }
   if(flights.length>=8)flights.shift();
   const zone=browserTimeZone(),time=audio.current?.now()??Date.now();
   const year=zonedCalendar(nextLocalNewYear(time,zone),zone).year;
   const composition=pickFireworkComposition(Math.random,previous,year);previous=composition;
   const radius=Math.max(24,Math.min(width,height)*.125);
   const options={x:f.endX,y:f.endY,fromX:f.x,fromY:f.y,radius,ascent:1,burst:0};
   flights.push({flight:f,composition,radius,lights:compositionLightEvents(composition,options),lit:0,played:false});
   if(!raf)raf=requestAnimationFrame(draw);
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
 },[root,audio,animated,ambient,fullscreen,preview]);
 return null;
}
