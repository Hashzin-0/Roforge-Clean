"use client";
import {useEffect,useRef} from "react";
import {browserTimeZone,nextLocalNewYear} from "@/lib/utc-clock";
import {localClockFace} from "@/lib/header-clock";
import {paintClockPlate,paintLivingClock,paintClockOrbits,fullscreenClockLayout,skyColors} from "./seasonal/new-year-clock-art";
import styles from "./header-sky-clock.module.css";

/** The header uses the very same astronomical plate and living clock painter
 * as the ambient New Year scene. No WebGL model or alternate dial is loaded. */
export function HeaderSkyClock({now,animated,time}:{now:()=>number;animated:boolean;time:string}){
 const canvas=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const el=canvas.current;if(!el)return;
  const ctx=el.getContext("2d",{alpha:true});
  const plate=document.createElement("canvas"),base=plate.getContext("2d",{alpha:true});
  if(!ctx||!base)return;
  const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
  let w=0,h=0,dpr=1,raf=0,timer=0,deadline:number|null=null,second=-1,dead=false,light=false;
  let stage=fullscreenClockLayout(1,1),colors=skyColors(false);
  let clock:{anchor:Date;targetMs:number;year:number;preview:boolean;angles:{hour:number;minute:number;second:number}}|null=null;
  const resize=()=>{
   w=window.innerWidth;h=window.innerHeight;
   dpr=Math.min(window.devicePixelRatio||1,1.5,Math.sqrt(2200000/Math.max(1,w*h)));
   for(const c of [el,plate]){c.width=Math.max(1,Math.round(w*dpr));c.height=Math.max(1,Math.round(h*dpr));}
   ctx.setTransform(dpr,0,0,dpr,0,0);base.setTransform(dpr,0,0,dpr,0,0);
   stage=fullscreenClockLayout(w,h);light=document.documentElement.dataset.theme==="light";colors=skyColors(light);
   paintClockPlate(base,stage,colors,light);deadline=null;second=-1;
  };
  const stop=()=>{cancelAnimationFrame(raf);window.clearTimeout(timer);raf=0;timer=0;deadline=null;};
  const draw=(ts:number)=>{
   raf=0;timer=0;if(dead||document.hidden)return;
   const wall=now(),sec=Math.floor(wall/1000),moving=animated&&!motion.matches;
   const period=1000/30,drawDue=deadline===null||ts>=deadline-1.5||ts<deadline-period*2;
   if(drawDue)deadline=deadline===null||ts-deadline>period*2?ts+period:deadline+period*(1+Math.floor(Math.max(0,ts-deadline)/period));
   if((moving&&drawDue)||sec!==second){
    if(sec!==second||!clock){
     second=sec;
     const zone=browserTimeZone(),face=localClockFace(wall,zone);
     clock={anchor:new Date(wall),targetMs:nextLocalNewYear(wall,zone),year:face.year,preview:false,angles:face.angles};
    }
    ctx.clearRect(0,0,w,h);ctx.drawImage(plate,0,0,plate.width,plate.height,0,0,w,h);
    paintClockOrbits(ctx,stage,colors,moving?ts/1000:0);
    paintLivingClock(ctx,stage,colors,clock,wall,moving?ts/1000:0,0,false,light,moving);
   }
   if(moving)raf=requestAnimationFrame(draw);
   else timer=window.setTimeout(()=>{raf=requestAnimationFrame(draw);},Math.max(1,1000-wall%1000));
  };
  const restart=()=>{stop();if(!document.hidden)raf=requestAnimationFrame(draw);};
  const onResize=()=>{resize();restart();};
  const theme=new MutationObserver(()=>{if((document.documentElement.dataset.theme==="light")!==light)onResize();});
  theme.observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
  resize();restart();window.addEventListener("resize",onResize,{passive:true});
  document.addEventListener("visibilitychange",restart);motion.addEventListener("change",restart);
  return ()=>{dead=true;stop();theme.disconnect();window.removeEventListener("resize",onResize);
   document.removeEventListener("visibilitychange",restart);motion.removeEventListener("change",restart);};
 },[now,animated]);
 return <><canvas ref={canvas} className={styles.canvas} aria-hidden="true"/>
  <span className={styles.srOnly} role="timer" aria-live="off">Hora local {time}</span></>;
}
