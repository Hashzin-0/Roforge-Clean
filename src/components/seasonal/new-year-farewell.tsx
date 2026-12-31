"use client";
import {useEffect,useState} from "react";
import {farewellFrame,farewellText} from "@/lib/new-year-farewell";
import {FINALE_BELL,FINALE_END} from "@/lib/new-year-finale";
import styles from "./new-year-finale.module.css";

export function NewYearFarewell({target,year,now,animated}:{target:number;year:number;now:()=>number;animated:boolean}){
 const [elapsed,setElapsed]=useState(()=>now()-target);
 const [motion,setMotion]=useState(animated);
 useEffect(()=>{
  let raf=0,timer=0,last=-Infinity,dead=false;
  const media=window.matchMedia("(prefers-reduced-motion: reduce)");
  const tick=(ts:number)=>{
   if(dead)return;
   const t=now()-target,enabled=animated&&!media.matches&&document.documentElement.dataset.motion!=="off";
   setMotion(enabled);
   if(ts-last>=30||t<FINALE_BELL){last=ts;setElapsed(t);}
   if(t<FINALE_BELL){timer=window.setTimeout(()=>tick(performance.now()),FINALE_BELL-t);return;}
   if(!document.hidden&&t<FINALE_END){
    if(enabled)raf=requestAnimationFrame(tick);else timer=window.setTimeout(()=>tick(performance.now()),80);
   }
  };
  const restart=()=>{cancelAnimationFrame(raf);window.clearTimeout(timer);tick(performance.now());};
  restart();media.addEventListener("change",restart);document.addEventListener("visibilitychange",restart);
  return ()=>{dead=true;cancelAnimationFrame(raf);window.clearTimeout(timer);media.removeEventListener("change",restart);
   document.removeEventListener("visibilitychange",restart);};
 },[target,now,animated]);
 const text=farewellText(year),frame=farewellFrame(text,elapsed,motion);
 if(!frame.visible)return null;
 return <div className={styles.farewell} role="img" aria-label={text}>
  <span className={styles.farewellGlyphs} aria-hidden="true">
   {frame.glyphs.map((g,i)=><span key={i} style={{opacity:g.opacity,filter:g.blur?`blur(${g.blur}px)`:undefined,
    transform:`translateY(${g.y*100}%) scale(${g.scale})`}}>{g.char===" "?"\u00a0":g.char}</span>)}
  </span>
  {frame.beam!==null&&<span aria-hidden="true" className={styles.farewellBeam} style={{left:`${frame.beam*100}%`}}/>}
 </div>;
}
