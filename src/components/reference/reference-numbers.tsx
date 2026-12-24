"use client";
import {useEffect,useId,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {referenceFeedback,referenceMotion} from "@/lib/reference-feedback";
const labels=["Skills","Agentes","MCP"];
function CountUp({value,visible}:{value:number;visible:boolean}){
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
 return <strong aria-label={String(value)}>{shown}</strong>;
}
type Point=[number,number];
function lightning(a:Point,b:Point){
 const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy)||1;
 const angle=Math.atan2(dy,dx)*180/Math.PI;
 type Knot={x:number;y:number};
 const count=Math.max(6,Math.min(18,Math.round(length/22)));
 const amplitude=Math.min(24,Math.max(9,length*.095));
 const points:Knot[]=[{x:0,y:0}];
 let side=Math.random()<.5?-1:1;
 for(let i=1;i<count;i++){
  const t=(i+(Math.random()-.5)*.58)/count;
  const envelope=Math.pow(Math.sin(Math.PI*t),.55);
  const y=side*amplitude*(.38+Math.random()*.8)*envelope;
  const previous=points[points.length-1],x=t*length;
  // A smaller, independently varied kink interrupts some of the long strokes.
  if(Math.random()<.48){
   const u=.35+Math.random()*.3;
   points.push({x:previous.x+(x-previous.x)*u,y:previous.y+(y-previous.y)*u+(Math.random()-.5)*amplitude*.46*envelope});
  }
  points.push({x,y});
  if(Math.random()<.83)side*=-1;
 }
 points.push({x:length,y:0});
 const line=points.map((p,i)=>(i?"L":"M")+p.x.toFixed(2)+" "+p.y.toFixed(2)).join(" ");
 // One closed, irregular silhouette follows the same center path.
 const upper:Knot[]=[],lower:Knot[]=[];
 points.forEach((p,i)=>{
  const taper=Math.pow(Math.sin(Math.PI*i/(points.length-1)),.45);
  const thickness=taper*(1.4+Math.random()*2.8);
  upper.push({x:p.x,y:p.y-thickness*(.6+Math.random()*.65)});
  lower.push({x:p.x,y:p.y+thickness*(.6+Math.random()*.65)});
 });
 const edge=[...upper,...lower.reverse()];
 const ribbon=edge.map((p,i)=>(i?"L":"M")+p.x.toFixed(2)+" "+p.y.toFixed(2)).join(" ")+" Z";
 const extent=amplitude*2+12;
 const coreEdge=[...points.map((p,i)=>({x:p.x,y:p.y-Math.sin(Math.PI*i/(points.length-1))*.85})),
  ...points.map((p,i)=>({x:p.x,y:p.y+Math.sin(Math.PI*i/(points.length-1))*.85})).reverse()];
 const core=coreEdge.map((p,i)=>(i?"L":"M")+p.x.toFixed(2)+" "+p.y.toFixed(2)).join(" ")+" Z";
 return {transform:`translate(${a[0]} ${a[1]}) rotate(${angle})`,length,extent,line,ribbon,core};
}
export function ReferenceNumbers({counts}:{counts:number[]}){
 const id="strike-"+useId().replace(/[^a-zA-Z0-9_-]/g,"");
 const root=useRef<HTMLDivElement>(null);
 const [values,setValues]=useState(()=>labels.map((_,i)=>counts[i]??0));
 const valuesRef=useRef(values),maxRef=useRef(counts);
 maxRef.current=counts;
 const recovery=useRef<number[]>([]),hold=useRef<{index:number;timer:number}|null>(null);
 const strikeVersion=useRef(0);
 function updateValues(next:number[]){valuesRef.current=next;setValues(next);}
 function stopHold(){
  if(hold.current){clearInterval(hold.current.timer);hold.current=null;}
 }
 function scheduleRecovery(index:number){
  clearTimeout(recovery.current[index]);
  const restore=()=>{
   const next=[...valuesRef.current],max=maxRef.current[index]??0;
   if(next[index]>=max)return;
   next[index]++;updateValues(next);
   if(next[index]<max)recovery.current[index]=window.setTimeout(restore,130);
  };
  const heat=thermal.current.cells[index].received;
  recovery.current[index]=window.setTimeout(restore,1000+Math.min(4,heat)*500);
 }

 const [visible,setVisible]=useState(false),[bolts,setBolts]=useState<ReturnType<typeof lightning>[]>([]);
 const [strikeState,setStrikeState]=useState<{source:number;targets:number[];version:number}|null>(null);
 const effect=useRef<{overlay:HTMLDivElement|null;animation:Animation|null;timers:number[]}>({overlay:null,animation:null,timers:[]});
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
 function addHeat(source:number,targets:number[]){
  const t=thermal.current,now=performance.now();
  coolAndPaint(now);
  t.cells.forEach((cell,i)=>{
   if(i===source)cell.emitted=Math.min(1,cell.emitted+.38);
   else if(targets.includes(i))cell.received=Math.min(4,cell.received+1);
  });
  coolAndPaint(now);
  if(!t.frame)t.frame=requestAnimationFrame(tick);
 }
 function clear(){
  const f=effect.current;f.timers.forEach(clearTimeout);f.timers=[];
  f.animation?.cancel();f.overlay?.remove();
 }
 useEffect(()=>{
  const el=root.current;if(!el)return;
  const observer=new IntersectionObserver(es=>{if(es[0].isIntersecting){setVisible(true);observer.disconnect();}},{threshold:.2});
  observer.observe(el);
  const stop=()=>stopHold();
  window.addEventListener("blur",stop);document.addEventListener("visibilitychange",stop);
  return()=>{observer.disconnect();clear();stopHold();recovery.current.forEach(clearTimeout);
   cancelAnimationFrame(thermal.current.frame);window.removeEventListener("blur",stop);document.removeEventListener("visibilitychange",stop);};
 },[]);
 function strike(index:number,first=false){
  if(!root.current)return;
  const targets=valuesRef.current.flatMap((n,i)=>i!==index&&n>0?[i]:[]);
  if(!targets.length){setBolts([]);return;}
  const next=[...valuesRef.current];
  targets.forEach(i=>next[i]--);
  updateValues(next);
  if(first)referenceFeedback("paint");
  addHeat(index,targets);
  targets.forEach(scheduleRecovery);
  if(!referenceMotion())return;
  clear();
  const version=++strikeVersion.current;
  setStrikeState({source:index,targets,version});
  const f=effect.current,buttons=Array.from(root.current.querySelectorAll("button"));
  const centers:Point[]=buttons.map(n=>{const r=(n.querySelector("strong")??n).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];});
  setBolts(targets.map(i=>lightning(centers[index],centers[i])));
  if(first){
   const overlay=document.createElement("div");overlay.className="page-negative";overlay.setAttribute("aria-hidden","true");document.body.appendChild(overlay);f.overlay=overlay;
   f.animation=overlay.animate([{backdropFilter:"invert(0) brightness(1)",offset:0},{backdropFilter:"invert(1) brightness(1.4)",offset:.09},{backdropFilter:"invert(1) brightness(.55)",offset:.28},{backdropFilter:"invert(0) brightness(.35)",offset:.52},{backdropFilter:"invert(0) brightness(1)",offset:1}],{duration:220,easing:"ease-out"});
   f.animation.onfinish=()=>overlay.remove();
  }
  f.timers.push(window.setTimeout(()=>setBolts([]),180));
  f.timers.push(window.setTimeout(()=>setStrikeState(null),1500));
 }
 function startHold(index:number){
  stopHold();strike(index,true);
  hold.current={index,timer:window.setInterval(()=>strike(index),250)};
 }

 return <div><p className="number-hint">Toque ou segure um número para ativar a energia.</p>
  <div className="nums interactive-nums" ref={root}>
   {labels.map((label,i)=><div className="number-metric" key={label}>
    <button type="button" aria-label={`${values[i]} ${label}, segure para ativar energia`}
     onPointerDown={e=>{if(e.button!==0)return;e.currentTarget.setPointerCapture(e.pointerId);startHold(i);}}
     onPointerUp={stopHold} onPointerCancel={stopHold} onLostPointerCapture={stopHold}
     onKeyDown={e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();if(!e.repeat)startHold(i);}}}
     onKeyUp={e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();stopHold();}}} onBlur={stopHold}
     onClick={e=>{if(e.detail===0&&!hold.current)strike(i,true);}}>
     <CountUp value={values[i]} visible={visible}/>
    </button>
    <span className="metric-name"><span className="metric-label">{label}</span>
     {strikeState&&(strikeState.source===i||strikeState.targets.includes(i))&&<span key={strikeState.version} className={"metric-smoke "+(strikeState.source===i?"source-smoke":"hit-smoke")} aria-hidden="true">
      {Array.from({length:5},(_,k)=><i key={k} style={{"--smoke-i":k} as React.CSSProperties}/>)}
     </span>}
    </span>
   </div>)}
  </div>
  {bolts.length>0&&createPortal(<svg key={strikeVersion.current} className="anime-lightning" aria-hidden="true">
   <defs>
    <linearGradient id={id+"-heat"} x1="0" y1="0" x2="0" y2="1">
     <stop offset="0" stopColor="#ff681d"/><stop offset=".48" stopColor="#ffae46"/><stop offset="1" stopColor="#ff7625"/>
    </linearGradient>
    {bolts.map((b,i)=><mask key={i} id={id+"-mask-"+i} maskUnits="userSpaceOnUse" x="-50" y={-b.extent} width={b.length+100} height={b.extent*2}>
     <path d={b.line} stroke="white" strokeWidth="18" fill="none" pathLength="1" className="bolt-reveal"/>
    </mask>)}
   </defs>
   {bolts.map((b,i)=><g key={i} transform={b.transform}>
    <g mask={`url(#${id}-mask-${i})`}>
     <path d={b.ribbon} fill={`url(#${id}-heat)`} fillRule="evenodd"/>
     <path d={b.core} fill="#fff2d8"/>
    </g>
   </g>)}
  </svg>,document.body)}
 </div>;
}
