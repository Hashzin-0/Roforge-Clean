"use client";
import {useEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {MechanicalClock} from "@/components/mechanical-clock";
import {clockPartGroup,clamp01,finaleHandAngle,finalePartScale,finaleStage,FINALE_LAUNCH,FINALE_BURST,FINALE_CLOCK_IN,FINALE_BELL,FINALE_END,smooth01} from "@/lib/new-year-finale";
import {localClockFace} from "@/lib/header-clock";
import {pickFireworkComposition,paintFireworkComposition,compositionLightEvents} from "@/lib/firework-composition";
import {emitFireworkLight} from "./new-year-firework-lighting";
import styles from "./new-year-finale.module.css";

type Props={target:number;year:number;now:()=>number;animated:boolean;onBell:()=>void;onDone:()=>void};
const FALLBACK_PARTS=["case","bezel","dial","indices","movement","gear","cap"] as const;
/** A non-WebGL fallback retains the same independently shrinking parts and
 * the final hand turn. It is not a replacement for the detailed GLB. */
function FinaleClockFallback({target,now}:{target:number;now:()=>number}){
 const [elapsed,setElapsed]=useState(()=>now()-target);
 useEffect(()=>{
  let raf=0,last=-Infinity;
  const tick=(t:number)=>{if(t-last>=32){last=t;setElapsed(now()-target);}raf=requestAnimationFrame(tick);};
  raf=requestAnimationFrame(tick);return ()=>cancelAnimationFrame(raf);
 },[target,now]);
 const handFace=localClockFace(target+23400);
 const shrink=(name:string,i:number)=>{
  const scale=finalePartScale(clockPartGroup(name),elapsed,i);
  return `translate(80 80) scale(${scale}) translate(-80 -80)`;
 };
 return <svg viewBox="0 0 160 160" aria-hidden="true" className={styles.fallback}>
  {FALLBACK_PARTS.map((part,i)=><g key={part} transform={shrink(
   part==="case"||part==="bezel"?part:part==="dial"?"dial":part==="indices"?"hour_indices":
   part==="cap"?"center_cap":"movement_"+part,i)}>
   {(part==="case"||part==="bezel"||part==="dial"||part==="movement"||part==="cap")?
    <circle cx="80" cy="80" r={part==="case"?76:part==="bezel"?70:part==="dial"?63:part==="movement"?40:4}
      fill={part==="dial"?"#242331":"none"} stroke={part==="bezel"?"#e6ad62":"#a07954"} strokeWidth={part==="case"?5:2}/>:
    part==="indices"?Array.from({length:60},(_,n)=><line key={n} x1="80" y1="15" x2="80" y2={n%5?19:23} stroke="#f3cd93" strokeWidth={n%5?1:2} transform={`rotate(${n*6} 80 80)`}/>):
    <path d="M80 46l5 11 12-4 1 13 11 6-8 10 4 12-13 4-8 11-9-10-12-4 4-12-8-10 12-7 1-12 11 4z" fill="#986c3f" stroke="#dfad67" strokeWidth="1"/>}
  </g>)}
  {(["hour","minute","second"] as const).map((hand,i)=>{
   const angle=finaleHandAngle(handFace.angles[hand]*Math.PI/180,elapsed)*180/Math.PI;
   const scale=finalePartScale("hands",elapsed,i);
   return <g key={hand} transform={`translate(80 80) rotate(${angle}) scale(${scale})`}>
    <path d={`M-2 7 L-${i===0?4:2} -5 L0 -${[35,48,57][i]} L${i===0?4:2} -5 L2 7 Z`} fill={i===2?"#ff7730":"#e8c68e"}/>
   </g>;
  })}
 </svg>;
}
export function NewYearFinale({target,year,now,animated,onBell,onDone}:Props){
 const canvas=useRef<HTMLCanvasElement>(null),callbacks=useRef({onBell,onDone});callbacks.current={onBell,onDone};
 const farewell=useRef<HTMLDivElement>(null);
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
  const composition={...pickFireworkComposition(Math.random,undefined,year),scale:1};
  let w=0,h=0,raf=0,timer=0,dead=false,played=false,completed=false,lit=0,lastDraw=-Infinity,transfer=false;
  let lights:ReturnType<typeof compositionLightEvents>=[];
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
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
   if(farewell.current)farewell.current.style.opacity=String(phase.greetingOpacity);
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
  if(animated)void import("@/components/mechanical-clock-renderer").then(m=>m.preloadMechanicalClock());
  const remaining=FINALE_LAUNCH-(now()-target);
  if(remaining>0)timer=window.setTimeout(()=>tick(performance.now()),remaining);else tick(performance.now());
  return ()=>{dead=true;cancelAnimationFrame(raf);window.clearTimeout(timer);window.removeEventListener("resize",resize);
   document.removeEventListener("visibilitychange",visibility);delete document.documentElement.dataset.nyFinale;};
 },[target,now,animated,year]);
 if(typeof document==="undefined")return null;
 return createPortal(<div className={styles.stage} data-ny-finale-layer="true" data-cover={animated&&stage.covering?"true":undefined}>
  <canvas ref={canvas} className={styles.canvas} aria-hidden="true"/>
  {stage.clock&&animated&&<div className={styles.clock} aria-hidden="true">
   <MechanicalClock now={now} finaleTarget={target} fallback={<FinaleClockFallback target={target} now={now}/>}/>
  </div>}
  {stage.greeting&&<div ref={farewell} className={styles.farewell} style={{opacity:stage.greetingOpacity}}>Até {year+1}</div>}
 </div>,document.body);
}
