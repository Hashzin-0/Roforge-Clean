"use client";
import {useEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {NewYearFinaleClock,prepareFinaleClockGrains} from "./new-year-finale-clock";
import {NewYearFarewell} from "./new-year-farewell";
import {clamp01,finaleStage,FINALE_LAUNCH,FINALE_BURST,FINALE_CLOCK_IN,FINALE_BELL,FINALE_END,smooth01} from "@/lib/new-year-finale";
import {pickFireworkComposition,paintFireworkComposition,compositionLightEvents} from "@/lib/firework-composition";
import {emitFireworkLight} from "./new-year-firework-lighting";
import styles from "./new-year-finale.module.css";

type Props={target:number;year:number;now:()=>number;animated:boolean;onBell:()=>void;onDone:()=>void};
export function NewYearFinale({target,year,now,animated,onBell,onDone}:Props){
 const canvas=useRef<HTMLCanvasElement>(null),callbacks=useRef({onBell,onDone});callbacks.current={onBell,onDone};
 const [stage,setStage]=useState(()=>finaleStage(now()-target));
 useEffect(()=>{
  const el=canvas.current;if(!el)return;
  const ctx=el.getContext("2d",{alpha:true,desynchronized:true});
  // The timeline, farewell and bell still complete if Canvas is unavailable.
  if(!ctx){
   const bell=window.setTimeout(()=>{if(!document.hidden)callbacks.current.onBell();},Math.max(0,target+FINALE_BELL-now()));
   const done=window.setTimeout(()=>callbacks.current.onDone(),Math.max(0,target+FINALE_END-now()));
   return ()=>{window.clearTimeout(bell);window.clearTimeout(done);};
  }
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  const cancelGrains=animated&&!reduced.matches?prepareFinaleClockGrains():()=>{};
  const composition={...pickFireworkComposition(Math.random,undefined,year),scale:1};
  let w=0,h=0,raf=0,timer=0,dead=false,played=false,completed=false,lit=0,lastDraw=-Infinity,transfer=false;
  let lights:ReturnType<typeof compositionLightEvents>=[];
  const resize=()=>{
   w=window.innerWidth;h=window.innerHeight;
   const dpr=Math.min(window.devicePixelRatio||1,1.5,Math.sqrt(2200000/Math.max(1,w*h)));
   el.width=Math.max(1,Math.round(w*dpr));el.height=Math.max(1,Math.round(h*dpr));ctx.setTransform(dpr,0,0,dpr,0,0);
   lights=compositionLightEvents(composition,{x:w/2,y:h/2,fromX:w/2,fromY:h+20,radius:Math.hypot(w,h)*.76,ascent:1,burst:0});
  };
  const draw=(t:number)=>{
   ctx.clearRect(0,0,w,h);
   if(!animated||reduced.matches)return;
   const p=finaleStage(t),cx=w/2,cy=h/2;
   if(t<FINALE_LAUNCH||t>=FINALE_END)return;
   const fade=1-smooth01((t-26000)/(FINALE_END-26000));
   const cover=smooth01((t-FINALE_BURST)/600)*fade;
   if(cover>0){
    ctx.fillStyle=`rgba(8,7,13,${cover})`;ctx.fillRect(0,0,w,h);
   }
   const burstAge=t-FINALE_BURST;
   if(burstAge<2100){
    const radius=Math.hypot(w,h)*.76;
    const burst=burstAge<0?-1:clamp01(burstAge/2100);
    const ascent=clamp01((t-FINALE_LAUNCH)/(FINALE_BURST-FINALE_LAUNCH));
    if(burstAge>=0){
     const a=(1-burst)*.56,r=Math.max(w,h)*(.25+burst*.65);
     const glow=ctx.createRadialGradient(cx,cy,0,cx,cy,r);
     glow.addColorStop(0,`rgba(255,192,111,${a})`);glow.addColorStop(.45,`rgba(255,104,45,${a*.36})`);glow.addColorStop(1,"rgba(255,90,30,0)");
     ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
    }
    paintFireworkComposition(ctx,composition,{x:cx,y:cy,fromX:cx,fromY:h+20,radius,ascent,burst,opacity:fade});
   }
   // Once the burst clears, the dark stage supports the individual clock parts.
   if(p.clock&&t>FINALE_BELL-150){
    const a=smooth01((t-FINALE_BELL+150)/450)*fade;
    if(a){ctx.save();ctx.globalCompositeOperation="screen";const g=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.min(w,h)*.36);
     g.addColorStop(0,`rgba(255,158,76,${.16*a})`);g.addColorStop(1,"rgba(255,120,55,0)");ctx.fillStyle=g;ctx.fillRect(0,0,w,h);ctx.restore();}
   }
  };
  const tick=(ts:number)=>{
   raf=0;if(dead)return;
   const t=now()-target,phase=finaleStage(t);
   const burstProgress=(t-FINALE_BURST)/2100;
   while(lit<lights.length&&burstProgress>=lights[lit].at){
    const light=lights[lit++];
    if(animated&&!reduced.matches&&!document.hidden&&burstProgress-light.at<.17)
     emitFireworkLight({...light,radius:Math.min(1800,light.radius*1.4)});
   }
   if(t>=FINALE_BELL&&!played){played=true;if(!document.hidden&&t-FINALE_BELL<350)callbacks.current.onBell();}
   if(phase.ended){if(!completed){completed=true;callbacks.current.onDone();}return;}
   const nextTransfer=t>=FINALE_CLOCK_IN;
   if(nextTransfer!==transfer){transfer=nextTransfer;
    if(transfer)document.documentElement.dataset.nyFinale="transfer";else delete document.documentElement.dataset.nyFinale;
   }
   setStage(old=>old.covering===phase.covering&&old.clock===phase.clock&&old.greeting===phase.greeting&&old.ended===phase.ended?old:phase);
   if(!document.hidden&&ts-lastDraw>=32){lastDraw=ts;draw(t);}
   if(document.hidden)return;
   if(!animated||reduced.matches){timer=window.setTimeout(()=>tick(performance.now()),100);return;}
   raf=requestAnimationFrame(tick);
  };
  const visibility=()=>{if(document.hidden){cancelAnimationFrame(raf);window.clearTimeout(timer);ctx.clearRect(0,0,w,h);}
   else{cancelAnimationFrame(raf);window.clearTimeout(timer);tick(performance.now());}};
  resize();window.addEventListener("resize",resize);document.addEventListener("visibilitychange",visibility);
  const remaining=FINALE_LAUNCH-(now()-target);
  if(remaining>0)timer=window.setTimeout(()=>tick(performance.now()),remaining);else tick(performance.now());
  return ()=>{dead=true;cancelGrains();cancelAnimationFrame(raf);window.clearTimeout(timer);window.removeEventListener("resize",resize);
   document.removeEventListener("visibilitychange",visibility);delete document.documentElement.dataset.nyFinale;};
 },[target,now,animated,year]);
 if(typeof document==="undefined")return null;
 return createPortal(<div className={styles.stage} data-ny-finale-layer="true" data-cover={animated&&stage.covering?"true":undefined}>
  <canvas ref={canvas} className={styles.canvas} aria-hidden="true"/>
  {stage.clock&&animated&&<NewYearFinaleClock target={target} year={year} now={now}/>}
  {stage.greeting&&<NewYearFarewell target={target} year={year} now={now} animated={animated}/>}
 </div>,document.body);
}
