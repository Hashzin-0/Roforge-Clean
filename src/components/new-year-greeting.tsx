"use client";
import {useEffect,useState} from "react";
import {greetingGlyphs,greetingSequence,GREETING_DURATION_MS,localClockFace} from "@/lib/header-clock";
import styles from "./new-year-greeting.module.css";

/** Animate only the active pop or beam. Holds use a single timeout, not a
 * continuous RAF. Accessible text never exposes the scrambling glyphs. */
export function NewYearGreeting({startsAt,now,animated,year,zone}:{startsAt:number;now:()=>number;animated:boolean;year:number;zone?:string}){
 const [elapsed,setElapsed]=useState(-1);
 const [allowMotion,setAllowMotion]=useState(true);
 useEffect(()=>{
  let frame=0,timer=0,last=-Infinity,dead=false;
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  const render=()=>{
   if(dead)return;
   const t=now()-startsAt,enabled=animated&&!reduced.matches&&document.documentElement.dataset.motion!=="off";
   setAllowMotion(enabled);
   if(t<0){setElapsed(-1);timer=window.setTimeout(render,-t);return;}
   if(t>=GREETING_DURATION_MS){
    setElapsed(t);
    const wall=now();timer=window.setTimeout(render,Math.max(1,1000-wall%1000));return;
   }
   const phase=greetingSequence(t,enabled,year);
   if(t-last>=30||!phase.moving){setElapsed(t);last=t;}
   if(!Number.isFinite(phase.next))return;
   if(enabled&&phase.moving)frame=requestAnimationFrame(render);
   else timer=window.setTimeout(render,Math.max(1,phase.next-t));
  };
  render();
  return ()=>{dead=true;cancelAnimationFrame(frame);window.clearTimeout(timer);};
 },[startsAt,now,animated,year]);
 const phase=greetingSequence(Math.max(0,elapsed),allowMotion,year);
 const glyphs=greetingGlyphs(phase.age,allowMotion,phase.text);
 // Group long messages by word so they wrap on narrow phones without
 // splitting a word or shrinking the letters to an unreadable size.
 const words:Array<Array<{glyph:typeof glyphs[number];index:number}>>=[[]];
 glyphs.forEach((glyph,index)=>{
  if(glyph.char===" "){words.push([]);return;}
  words[words.length-1].push({glyph,index});
 });
 if(elapsed>=GREETING_DURATION_MS)return <span>{localClockFace(startsAt+elapsed,zone).time}</span>;
 return <span className={styles.greeting} aria-label={phase.text} data-long={phase.text.length>20?"true":undefined}>
  <span aria-hidden="true" className={styles.glyphs} style={phase.beam?{clipPath:`inset(0 0 0 ${phase.wipe*100}%)`}:undefined}>
   {elapsed>=0&&words.map((word,w)=><span className={styles.word} key={w}>
    {word.map(({glyph:g,index})=><span key={index} style={{
     transform:`translateY(${g.y*100}%) scale(${g.scale})`,opacity:g.opacity
    }}>{g.char}</span>)}
   </span>)}
  </span>
  {elapsed>=0&&phase.beam&&<span aria-hidden="true" className={styles.beam} style={{left:`${phase.wipe*100}%`}}/>}
 </span>;
}
