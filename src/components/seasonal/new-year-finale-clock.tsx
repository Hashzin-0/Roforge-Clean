"use client";
import {useEffect,useRef} from "react";
import {localClockFace} from "@/lib/header-clock";
import {finaleHandAngle,FINALE_SPIN} from "@/lib/new-year-finale";
import {FINALE_CLOCK_LAYERS,clockDissolveProgress,clockGrainThreshold,clockGrainAlpha,type FinaleClockLayer} from "@/lib/new-year-clock-dissolve";
import {paintClockPlate,paintClockOrbits,paintLivingClock,skyColors,type LivingClockPart} from "./new-year-clock-art";
import styles from "./new-year-finale.module.css";

const MASK=256;
const grainCache=new Map<FinaleClockLayer,Float32Array>();
function grains(name:FinaleClockLayer){
 let data=grainCache.get(name);if(data)return data;
 data=new Float32Array(MASK*MASK);
 for(let y=0;y<MASK;y++)for(let x=0;x<MASK;x++)data[y*MASK+x]=clockGrainThreshold(name,x,y);
 grainCache.set(name,data);return data;
}
/** Warm the deterministic masks during the countdown/launch, one part per
 * idle turn, rather than doing all the noise work at the burst handoff. */
export function prepareFinaleClockGrains(){
 let index=0,id=0,cancelled=false;
 const idle=typeof window.requestIdleCallback==="function";
 const schedule=()=>{id=idle?window.requestIdleCallback(step,{timeout:500}):window.setTimeout(step,30);};
 const step=()=>{if(cancelled)return;grains(FINALE_CLOCK_LAYERS[index++]);if(index<FINALE_CLOCK_LAYERS.length)schedule();};
 schedule();
 return ()=>{cancelled=true;if(idle)window.cancelIdleCallback(id);else window.clearTimeout(id);};
}
type Layer={name:FinaleClockLayer;canvas:HTMLCanvasElement;ctx:CanvasRenderingContext2D;threshold:Float32Array;lastKey:number};
/** Same celestial artwork as the ambient scene, rendered as independent
 * components. Only their seeded alpha grains change during the dissolve. */
export function NewYearFinaleClock({target,year,now}:{target:number;year:number;now:()=>number}){
 const canvas=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const out=canvas.current;if(!out)return;
  const ctx=out.getContext("2d",{alpha:true});if(!ctx)return;
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  const mask=document.createElement("canvas");mask.width=mask.height=MASK;
  const m=mask.getContext("2d");if(!m)return;
  const maskImage=m.createImageData(MASK,MASK);
  for(let i=0;i<MASK*MASK;i++){maskImage.data[i*4]=255;maskImage.data[i*4+1]=255;maskImage.data[i*4+2]=255;}
  const scratch=document.createElement("canvas"),scratchCtx=scratch.getContext("2d");if(!scratchCtx)return;
  const layers:Layer[]=FINALE_CLOCK_LAYERS.map(name=>{
   const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d")!;
   return {name,canvas,ctx,threshold:grains(name),lastKey:NaN};
  });
  let size=1,side=1,ratio=1,raf=0,dead=false,lastDraw=-Infinity;
  const resize=()=>{
   size=Math.max(1,Math.min(window.innerWidth,window.innerHeight)*.39*3.35);
   ratio=Math.min(window.devicePixelRatio||1,1.25,850/size);
   side=Math.max(1,Math.round(size*ratio));out.width=out.height=side;
   out.style.width=out.style.height=size+"px";
   scratch.width=scratch.height=side;
   for(const l of layers){l.canvas.width=l.canvas.height=side;l.lastKey=NaN;}
   lastDraw=-Infinity;
  };
  const tick=(ts:number)=>{
   raf=0;if(dead||document.hidden||reduced.matches)return;
   if(ts-lastDraw<31){raf=requestAnimationFrame(tick);return;}
   lastDraw=ts;
   const wall=now(),elapsed=wall-target,colors=skyColors(false),r=size/3.35;
   const stage={cx:size/2,cy:size/2,radius:r};
   const face=localClockFace(elapsed>=FINALE_SPIN?target+FINALE_SPIN:wall);
   const angles={...face.angles};
   if(elapsed>=FINALE_SPIN)for(const key of ["hour","minute","second"] as const){
    angles[key]=finaleHandAngle(angles[key]*Math.PI/180,elapsed)*180/Math.PI;
   }
   const clock={anchor:new Date(wall),targetMs:target,year,preview:false,angles};
   ctx.clearRect(0,0,side,side);
   ctx.globalAlpha=Math.max(0,Math.min(1,(elapsed-19800)/350));
   for(const l of layers){
    const progress=clockDissolveProgress(l.name,elapsed);if(progress>=1)continue;
    const dynamic=l.name==="orbits"||l.name.startsWith("gear")||l.name==="sweep"||l.name==="hour"||l.name==="minute"||l.name==="second"||l.name==="inscription";
    const key=dynamic?Math.floor(ts/32):0;
    if(key!==l.lastKey){
     l.lastKey=key;l.ctx.setTransform(1,0,0,1,0,0);l.ctx.clearRect(0,0,side,side);
     l.ctx.setTransform(side/size,0,0,side/size,0,0);
     if(l.name==="plate")paintClockPlate(l.ctx,stage,colors,false);
     else if(l.name==="orbits")paintClockOrbits(l.ctx,stage,colors,ts/1000);
     else paintLivingClock(l.ctx,stage,colors,clock,wall,ts/1000,0,false,false,true,l.name as LivingClockPart);
    }
    if(progress<=0)ctx.drawImage(l.canvas,0,0);
    else{
     for(let i=0;i<l.threshold.length;i++)maskImage.data[i*4+3]=clockGrainAlpha(l.threshold[i],progress);
     m.putImageData(maskImage,0,0);
     scratchCtx.setTransform(1,0,0,1,0,0);scratchCtx.globalCompositeOperation="source-over";
     scratchCtx.clearRect(0,0,side,side);scratchCtx.drawImage(l.canvas,0,0);
     scratchCtx.globalCompositeOperation="destination-in";scratchCtx.drawImage(mask,0,0,side,side);
     scratchCtx.globalCompositeOperation="source-over";ctx.drawImage(scratch,0,0);
    }
   }
   ctx.globalAlpha=1;raf=requestAnimationFrame(tick);
  };
  const restart=()=>{cancelAnimationFrame(raf);if(!document.hidden&&!reduced.matches)raf=requestAnimationFrame(tick);};
  const onResize=()=>{resize();restart();};
  resize();restart();window.addEventListener("resize",onResize,{passive:true});document.addEventListener("visibilitychange",restart);reduced.addEventListener("change",restart);
  return ()=>{dead=true;cancelAnimationFrame(raf);window.removeEventListener("resize",onResize);document.removeEventListener("visibilitychange",restart);reduced.removeEventListener("change",restart);
   for(const l of layers){l.canvas.width=0;l.canvas.height=0;}scratch.width=0;scratch.height=0;mask.width=0;mask.height=0;};
 },[target,year,now]);
 return <canvas ref={canvas} className={styles.celestialClock} aria-hidden="true"/>;
}
