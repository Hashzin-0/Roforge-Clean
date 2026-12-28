"use client";
import {lazy,Suspense} from "react";
import {useVisualExperience} from "@/lib/use-visual-experience";
import {useEffect,useRef,useState} from "react";
import {lowerMetric,recoverMetric} from "@/lib/reference-number-values";

const Visual=lazy(()=>import("./reference-numbers-cinematics").then(m=>({default:m.ReferenceNumbersCinematics})));
const labels=["Skills","Agentes","MCP"];
const HOLD_MS=250;
type Props={counts:number[]};
function SimpleReferenceNumbers({counts,motion}:{counts:number[];motion:boolean}){
 const [values,setValues]=useState(()=>labels.map((_,i)=>counts[i]??0));
 const latest=useRef(values),max=useRef(counts);
 max.current=counts;
 const hold=useRef<{index:number;timer:number}|null>(null);
 const recovery=useRef(new Map<number,number>());
 const active=useRef(new Map<number,Animation>());
 const root=useRef<HTMLDivElement>(null);
 const stop=(index?:number)=>{
  if(hold.current&&(index===undefined||hold.current.index===index)){
   clearInterval(hold.current.timer);hold.current=null;
  }
 };
 useEffect(()=>{
  const resume=()=>{if(document.hidden)stop();};
  const blur=()=>stop();
  const timers=recovery.current,animations=active.current;
  document.addEventListener("visibilitychange",resume);
  window.addEventListener("blur",blur);
  return()=>{
   stop();
   timers.forEach(clearTimeout);
   animations.forEach(animation=>animation.cancel());
   document.removeEventListener("visibilitychange",resume);
   window.removeEventListener("blur",blur);
  };
 },[]);
 useEffect(()=>{
  if(!motion)active.current.forEach(animation=>animation.cancel());
 },[motion]);
 function update(index:number,value:number){
  latest.current=[...latest.current];
  latest.current[index]=value;
  setValues(latest.current);
 }
 function restore(index:number){
  const value=recoverMetric(latest.current[index],max.current[index]??0);
  update(index,value);
  if(value<(max.current[index]??0))recovery.current.set(index,window.setTimeout(()=>restore(index),90));
  else recovery.current.delete(index);
 }
 function strike(index:number,pulses=0){
  labels.forEach((_,i)=>{
   if(i!==index){
    update(i,lowerMetric(latest.current[i],max.current[i]??0,pulses));
    clearTimeout(recovery.current.get(i));
    recovery.current.set(i,window.setTimeout(()=>restore(i),750));
   }
   if(motion){
    const numeral=root.current?.querySelectorAll("strong")[i];
    if(numeral){
     active.current.get(i)?.cancel();
     active.current.set(i,numeral.animate([{opacity:.58},{opacity:1}],{duration:180,easing:"ease-out"}));
    }
   }
  });
 }
 function begin(index:number){
  stop();
  strike(index);
  let pulses=0;
  hold.current={index,timer:window.setInterval(()=>strike(index,++pulses),HOLD_MS)};
 }
 return <div><p className="number-hint">Toque ou segure um número para ativar a energia.</p>
  <div className="nums interactive-nums" ref={root}>
   {labels.map((label,i)=><div className="number-metric" key={label}>
    <button type="button" aria-label={`${values[i]} ${label}, segure para ativar energia`}
     onPointerDown={e=>{if(e.button!==0)return;e.currentTarget.setPointerCapture(e.pointerId);begin(i);}}
     onPointerUp={()=>stop(i)} onPointerCancel={()=>stop(i)} onLostPointerCapture={()=>stop(i)}
     onKeyDown={e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();if(!e.repeat)begin(i);}}}
     onKeyUp={e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();stop(i);}}} onBlur={()=>stop(i)}
     onClick={e=>{if(e.detail===0&&!hold.current)strike(i);}}>
     <strong aria-hidden="true"><span className="metric-figures">{values[i]}</span></strong>
    </button>
    <span className="metric-name">{label}</span>
   </div>)}
  </div>
 </div>;
}
export function ReferenceNumbers(props:Props){
 const {gates,motion}=useVisualExperience();
 const simple=<SimpleReferenceNumbers counts={props.counts} motion={motion}/>;
 return gates.metricSpectacle?<Suspense fallback={simple}><Visual {...props}/></Suspense>:simple;
}
