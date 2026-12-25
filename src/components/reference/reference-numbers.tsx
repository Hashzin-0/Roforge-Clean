"use client";
import {useEffect,useId,useRef,useState,type CSSProperties} from "react";
import {createPortal} from "react-dom";
import {referenceFeedback,referenceMotion} from "@/lib/reference-feedback";
import {impactSweep,letterSweepStep,lowerMetric,recoverMetric,sourceSweep,lightning,type Point,type LetterSweep} from "@/lib/reference-number-motion";
const TRAVEL_MS=72;
const HOLD_MS=250;
const labels=["Skills","Agentes","MCP"];
type Pulse={version:number;from:LetterSweep;phase:"source"|"hit"};
function CountUp({value,visible,event}:{value:number;visible:boolean;event?:Pulse}){
 const [shown,setShown]=useState(0);
 const started=useRef(false),frame=useRef(0);
 useEffect(()=>{
  if(!visible)return;
  if(started.current||!referenceMotion()){started.current=true;setShown(value);return;}
  started.current=true;
  const start=performance.now(),initial=value;
  const step=(now:number)=>{
   const t=Math.min(1,(now-start)/1600);
   setShown(Math.round(initial*(1-Math.pow(1-t,3))));
   if(t<1)frame.current=requestAnimationFrame(step);
  };
  frame.current=requestAnimationFrame(step);
  return()=>cancelAnimationFrame(frame.current);
 },[value,visible]);
 const glyphs=Array.from(String(shown));
 return <strong aria-hidden="true">
  <span key={event?.version??"rest"} className="metric-figures" data-sweep={event?.from}>
   {glyphs.map((glyph,j)=><span className="metric-digit" key={j} data-glyph={glyph}
    style={event?{"--letter-step":letterSweepStep(glyphs.length,j,event.from)} as CSSProperties:undefined}>{glyph}</span>)}
  </span>
 </strong>;
}
export function ReferenceNumbers({counts}:{counts:number[]}){
 const id="strike-"+useId().replace(/[^a-zA-Z0-9_-]/g,"");
 const root=useRef<HTMLDivElement>(null);
 const [values,setValues]=useState(()=>labels.map((_,i)=>counts[i]??0));
 const valuesRef=useRef(values),maxRef=useRef(counts);
 maxRef.current=counts;
 const recovery=useRef<number[]>([]),hold=useRef<{index:number;timer:number}|null>(null);
 const sequence=useRef(0);
 function updateValues(next:number[]){valuesRef.current=next;setValues(next);}
 function stopHold(index?:number){
  if(hold.current&&(index===undefined||hold.current.index===index)){clearInterval(hold.current.timer);hold.current=null;}
 }
 function scheduleRecovery(index:number){
  clearTimeout(recovery.current[index]);
  const restore=()=>{
   const next=[...valuesRef.current],max=maxRef.current[index]??0;
   if(next[index]>=max)return;
   next[index]=recoverMetric(next[index],max);updateValues(next);
   if(next[index]<max)recovery.current[index]=window.setTimeout(restore,90);
  };
  const heat=thermal.current.cells[index].received;
  recovery.current[index]=window.setTimeout(restore,750+Math.min(4,heat)*260);
 }

 const [visible,setVisible]=useState(false);
 type Bolt={id:number;target:number;from:LetterSweep;heldPulses:number;shape:ReturnType<typeof lightning>};
 const [pulses,setPulses]=useState<Partial<Record<number,Pulse>>>({});
 const [bolts,setBolts]=useState<Bolt[]>([]);
 const arrivals=useRef(new Map<number,number>());
 const lifetimes=useRef(new Map<number,number>());
 const thermal=useRef({cells:labels.map(()=>({received:0,emitted:0})),last:0,frame:0});
 function coolAndPaint(now:number){
  const t=thermal.current,dt=t.last?Math.max(0,now-t.last):0;t.last=now;
  let active=false;
  const metrics=root.current?.querySelectorAll<HTMLElement>(".number-metric");
  t.cells.forEach((cell,i)=>{
   cell.received*=Math.exp(-dt/(650+cell.received*220));
   cell.emitted*=Math.exp(-dt/150);
   const heat=cell.received+cell.emitted;
   if(heat<.008){cell.received=0;cell.emitted=0;metrics?.[i]?.style.removeProperty("--metric-warm");metrics?.[i]?.style.removeProperty("--metric-hot");}
   else {
    active=true;
    const style=metrics?.[i]?.style;
    style?.setProperty("--metric-warm",String(Math.min(1,heat)));
    style?.setProperty("--metric-hot",String(Math.min(1,heat*.62)));
   }
  });
  return active;
 }
 function tick(now:number){
  const t=thermal.current;
  if(coolAndPaint(now))t.frame=requestAnimationFrame(tick);
  else {t.frame=0;t.last=0;}
 }
 function addHeat(index:number,phase:Pulse["phase"]){
  const t=thermal.current,now=performance.now();
  coolAndPaint(now);
  const cell=t.cells[index];
  if(phase==="source")cell.emitted=Math.min(1,cell.emitted+.38);
  else cell.received=Math.min(4,cell.received+1);
  coolAndPaint(now);
  if(!t.frame)t.frame=requestAnimationFrame(tick);
 }
 function pulse(index:number,from:LetterSweep,phase:Pulse["phase"]){
  addHeat(index,phase);
  const version=++sequence.current;
  setPulses(old=>({...old,[index]:{version,from,phase}}));
 }
 function hit(index:number,from:LetterSweep,withMotion:boolean,heldPulses:number){
  const next=[...valuesRef.current];
  next[index]=lowerMetric(next[index],maxRef.current[index]??0,heldPulses);
  updateValues(next);
  if(withMotion)pulse(index,from,"hit");
  scheduleRecovery(index);
 }
 function land(bolt:Bolt){
  const pending=arrivals.current.get(bolt.id);
  if(pending===undefined)return;
  clearTimeout(pending);
  arrivals.current.delete(bolt.id);
  hit(bolt.target,bolt.from,referenceMotion(),bolt.heldPulses);
 }
 useEffect(()=>{
  const el=root.current;if(!el)return;
  const observer=new IntersectionObserver(es=>{if(es[0].isIntersecting){setVisible(true);observer.disconnect();}},{threshold:.2});
  observer.observe(el);
  const stop=()=>stopHold();
  window.addEventListener("blur",stop);document.addEventListener("visibilitychange",stop);
  const pending=arrivals.current,expires=lifetimes.current,recoveries=recovery.current,heat=thermal.current;
  return()=>{observer.disconnect();stopHold();recoveries.forEach(clearTimeout);
   pending.forEach(clearTimeout);pending.clear();expires.forEach(clearTimeout);expires.clear();
   cancelAnimationFrame(heat.frame);heat.frame=0;heat.last=0;window.removeEventListener("blur",stop);document.removeEventListener("visibilitychange",stop);};
 },[]);
 function strike(index:number,first=false,heldPulses=0){
  if(!root.current)return;
  const buttons=Array.from(root.current.querySelectorAll("button"));
  const centers:Point[]=buttons.map(n=>{const r=(n.querySelector("strong")??n).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];});
  const origin=centers[index];
  if(!origin)return;
  const targets=centers.flatMap((center,i)=>i===index?[]:[{index:i,center,from:impactSweep(origin[0],center[0],index,i)}]);
  if(first)referenceFeedback("paint");
  if(!referenceMotion()){
   targets.forEach(target=>hit(target.index,target.from,false,heldPulses));
   return;
  }
  pulse(index,sourceSweep(index,labels.length),"source");
  const incoming=targets.map(target=>({
   id:++sequence.current,target:target.index,from:target.from,heldPulses,shape:lightning(origin,target.center)
  }));
  for(const bolt of incoming){
   // Normally the SVG arrival owns the impact; this fallback handles an
   // interrupted animation (e.g. switching motion preferences mid-flight).
   arrivals.current.set(bolt.id,window.setTimeout(()=>land(bolt),TRAVEL_MS+180));
   lifetimes.current.set(bolt.id,window.setTimeout(()=>{
    lifetimes.current.delete(bolt.id);
    setBolts(old=>old.filter(item=>item.id!==bolt.id));
   },TRAVEL_MS+260));
  }
  setBolts(old=>[...old,...incoming]);
 }
 function startHold(index:number){
  stopHold();strike(index,true);
  let pulses=0;
  hold.current={index,timer:window.setInterval(()=>strike(index,false,++pulses),HOLD_MS)};
 }

 return <div><p className="number-hint">Toque ou segure um número para ativar a energia.</p>
  <div className="nums interactive-nums" ref={root}>
   {labels.map((label,i)=>{
    const event=pulses[i],letters=Array.from(label);
    return <div className="number-metric" key={label} data-phase={event?.phase}>
     <button type="button" aria-label={`${values[i]} ${label}, segure para ativar energia`}
      onPointerDown={e=>{if(e.button!==0)return;e.currentTarget.setPointerCapture(e.pointerId);startHold(i);}}
      onPointerUp={()=>stopHold(i)} onPointerCancel={()=>stopHold(i)} onLostPointerCapture={()=>stopHold(i)}
      onKeyDown={e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();if(!e.repeat)startHold(i);}}}
      onKeyUp={e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();stopHold(i);}}} onBlur={()=>stopHold(i)}
      onClick={e=>{if(e.detail===0&&!hold.current)strike(i,true);}}>
      <CountUp value={values[i]} visible={visible} event={event}/>
     </button>
     <span className="metric-name"><span className="sr-only">{label}</span>
      <span key={event?.version??"rest"} className="metric-label" data-sweep={event?.from} aria-hidden="true">
       {letters.map((letter,j)=><span className="metric-letter" key={j}
        style={event?{"--letter-step":letterSweepStep(letters.length,j,event.from)} as CSSProperties:undefined}>{letter}</span>)}
      </span>
      {event&&<span key={"smoke-"+event.version} className={"metric-smoke "+(event.phase==="source"?"source-smoke":"hit-smoke")} aria-hidden="true">
       {Array.from({length:5},(_,k)=><i key={k} style={{"--smoke-i":k} as CSSProperties}/>)}
      </span>}
     </span>
    </div>;
   })}
  </div>
  {bolts.length>0&&createPortal(<svg className="anime-lightning" style={{"--bolt-travel":TRAVEL_MS+"ms"} as CSSProperties} aria-hidden="true">
   <defs>
    <linearGradient id={id+"-heat"} x1="0" y1="0" x2="0" y2="1">
     <stop offset="0" stopColor="#ff681d"/><stop offset=".48" stopColor="#ffae46"/><stop offset="1" stopColor="#ff7625"/>
    </linearGradient>
    {bolts.map(bolt=><mask key={bolt.id} id={id+"-mask-"+bolt.id} maskUnits="userSpaceOnUse" x="-50" y={-bolt.shape.extent} width={bolt.shape.length+100} height={bolt.shape.extent*2}>
     <path d={bolt.shape.line} stroke="white" strokeWidth="18" fill="none" pathLength="1" className="bolt-reveal" onAnimationEnd={()=>land(bolt)}/>
    </mask>)}
   </defs>
   {bolts.map(({shape:b,id:boltId})=><g className="metric-bolt" key={boltId} transform={b.transform}>
    <g mask={`url(#${id}-mask-${boltId})`}>
     <path d={b.ribbon} fill={`url(#${id}-heat)`} fillRule="evenodd"/>
     <path d={b.core} fill="#fff2d8"/>
    </g>
   </g>)}
  </svg>,document.body)}
 </div>;
}
