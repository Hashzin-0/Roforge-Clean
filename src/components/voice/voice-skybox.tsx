"use client";
import {useEffect,useState} from "react";
import {X} from "lucide-react";

export type VoiceSkyboxMessage={id:number;text:string};

export function VoiceSkybox({message,dismiss,left,below,tail}:{message:VoiceSkyboxMessage;dismiss:()=>void;left:number;below:boolean;tail:number}){
 const [length,setLength]=useState(0);
 const chars=Array.from(message.text);
 const typing=length===0;
 useEffect(()=>{
  if(matchMedia("(prefers-reduced-motion: reduce)").matches||document.documentElement.dataset.motion==="off"){
   setLength(message.text.length);return;
  }
  let start=0,frame=0,timer=0;
  const tick=(now:number)=>{
   if(!start)start=now;
   const next=Math.min(chars.length,1+Math.floor((now-start)/17));
   setLength(next);
   if(next<chars.length)frame=requestAnimationFrame(tick);
  };
  timer=window.setTimeout(()=>{frame=requestAnimationFrame(tick);},430);
  return()=>{window.clearTimeout(timer);cancelAnimationFrame(frame);};
 },[message.id,message.text.length,chars.length]);
 return <div className="voice-skybox" aria-label="Notificação do Gui" data-below={below} data-typing={typing} style={{left,"--skybox-tail":tail+"px"} as React.CSSProperties}>
  <svg className="voice-skybox-outline" viewBox="0 0 240 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
   <path d="M14 1H226Q239 1 239 14V86Q239 99 226 99H14Q1 99 1 86V14Q1 1 14 1Z" pathLength="1"/>
  </svg>
  <div role="status" aria-live="polite" className="sr-only">{message.text}</div>
  <p aria-hidden="true" className="voice-skybox-copy">{typing?<span className="voice-skybox-dots"><i>.</i><i>.</i></span>:chars.slice(0,length).join("")}</p>
  <button type="button" onClick={dismiss} className="voice-skybox-close" aria-label="Fechar notificação do Gui"><X size={15}/></button>
 </div>;
}
