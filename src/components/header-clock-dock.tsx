"use client";
import {useCallback,useEffect,useRef,useState,type CSSProperties,type PointerEvent as ReactPointerEvent} from "react";
import {browserTimeZone,createUtcClock,zonedNewYearMidnight,type UtcClock} from "@/lib/utc-clock";
import {localClockFace,localYearRoll,YEAR_ROLL_MS,GREETING_START_MS} from "@/lib/header-clock";
import {useSeasonalDateKey,useSeasonalTheme,seasonalEpochNow} from "@/lib/use-seasonal-theme";
import {useVisualExperience} from "@/lib/use-visual-experience";
import {NewYearGreeting} from "./new-year-greeting";
import {MechanicalClock} from "./mechanical-clock";
import {FINALE_CLOCK_IN} from "@/lib/new-year-finale";
import {HEADER_LIP_POINTS} from "./header-contour";
import styles from "./header-clock-dock.module.css";

type Face=ReturnType<typeof localClockFace>;
type Roll=ReturnType<typeof localYearRoll>;
const clamp=(n:number)=>Math.max(0,Math.min(1,n));

/** Only runs its clock while the drawer is open or being pulled. The UTC
 * estimate is shared with the site's clock endpoint and formatted locally. */
function useDockClock(enabled:boolean){
 const [face,setFace]=useState<Face|null>(null);
 const [roll,setRoll]=useState<Roll>(null);
 const clockRef=useRef<UtcClock|null>(null);
 const now=useCallback(()=>clockRef.current?.now()??Date.now(),[]);
 useEffect(()=>{
  if(!enabled)return;
  const clock=createUtcClock({samples:1});clockRef.current=clock;let timer=0,dead=false;
  const tick=()=>{
   if(dead)return;
   const now=clock.now(),zone=browserTimeZone();
   setFace(localClockFace(now,zone));setRoll(localYearRoll(now,zone));
   window.clearTimeout(timer);timer=window.setTimeout(tick,Math.max(1,1000-now%1000));
  };
  const sync=()=>{if(!document.hidden){void clock.sync().then(()=>{if(!dead)tick();});tick();}};
  tick();sync();
  const refresh=window.setInterval(sync,900000);
  document.addEventListener("visibilitychange",sync);window.addEventListener("pageshow",sync);
  return ()=>{dead=true;clock.dispose();if(clockRef.current===clock)clockRef.current=null;window.clearTimeout(timer);window.clearInterval(refresh);
   document.removeEventListener("visibilitychange",sync);window.removeEventListener("pageshow",sync);};
 },[enabled]);
 return {face,roll,now};
}

function ClockFace({face,roll,greetingAt,now,animated,enabled}:{face:Face|null;roll:Roll;greetingAt:number|null;now:()=>number;animated:boolean;enabled:boolean}){
 const year=face?.year.toString()??"----",old=roll?.from.toString();
 const changed=Boolean(roll&&old&&old.slice(0,-1)===year.slice(0,-1));
 const hand=(angle:number,length:number,width:number,name:string)=>
  <line className={styles.hand} x1="80" y1="85" x2="80" y2={80-length} strokeWidth={width}
   data-hand={name} transform={`rotate(${angle} 80 80)`}/>;
 const rollStyle=changed&&roll?{animationDelay:`-${Math.floor(roll.elapsed)}ms`,"--year-roll-ms":YEAR_ROLL_MS+"ms"} as CSSProperties:undefined;
 return <>
  <div className={styles.year} aria-label={face?`Ano ${year}`:"Ano local"}>
   <span>{year.slice(0,-1)}</span><span className={styles.digit} aria-hidden="true">
    {changed?<><span className={styles.digitOut} style={rollStyle}>{old?.slice(-1)}</span>
     <span className={styles.digitIn} style={rollStyle}>{year.slice(-1)}</span></>:year.slice(-1)}
   </span>
  </div>
  <MechanicalClock now={now} enabled={enabled} className={styles.face} fallback={<svg viewBox="0 0 160 160" className={styles.fallbackFace} aria-hidden="true">
   <circle cx="80" cy="80" r="76" className={styles.outerRing}/>
   <circle cx="80" cy="80" r="70" className={styles.innerRing}/>
   {Array.from({length:60},(_,i)=>{
    const major=i%5===0;
    return <line key={i} x1="80" y1={major?15:19} x2="80" y2={major?24:23}
     transform={`rotate(${i*6} 80 80)`} className={major?styles.majorMark:styles.mark}/>;
   })}
   <circle cx="80" cy="80" r="49" className={styles.innerRing}/>
   {hand(face?.angles.hour??0,35,4,"hour")}
   {hand(face?.angles.minute??0,49,2.7,"minute")}
   {hand(face?.angles.second??0,57,1.5,"second")}
   <circle cx="80" cy="80" r="4" className={styles.pivot}/>
  </svg>}/>
  <div className={styles.readout} aria-label={greetingAt===null?(face?`Hora local ${face.time}`:"Carregando hora local"):undefined}>
   {greetingAt===null?face?.time??"--:--:--":<NewYearGreeting startsAt={greetingAt+GREETING_START_MS} now={now} animated={animated} year={face?.year??0}/>}
  </div>
 </>;
}

/** Mounted inside the shared header. On standalone routes (Engines/auth),
 * the same pull-tab has its own small matching skin. */
export function HeaderClockDock({standalone=false}:{standalone?:boolean}){
 const root=useRef<HTMLDivElement>(null),panel=useRef<HTMLDivElement>(null);
 const gesture=useRef<{id:number;y:number;start:number;value:number;travel:number;height:number}|null>(null);
 const suppressClick=useRef(false);
 const autoClose=useRef(0),lastDate=useRef("");
 const [open,setOpen]=useState(false),[engaged,setEngaged]=useState(false);
 const {face,roll,now}=useDockClock(open||engaged);
 const dateKey=useSeasonalDateKey(),{active}=useSeasonalTheme();
 const {motion,gates}=useVisualExperience();
 const skin=useCallback(()=>standalone?root.current:root.current?.closest<HTMLElement>(".rf-site-header"),[standalone]);
 const write=useCallback((value:number,dragging:boolean)=>{
  const el=skin();if(!el)return;
  el.style.setProperty("--rf-clock-pull",String(value));
  if(dragging)el.dataset.clockDragging="true";else delete el.dataset.clockDragging;
 },[skin]);
 const cancelAuto=()=>{window.clearTimeout(autoClose.current);autoClose.current=0;};
 function settle(next:boolean){setOpen(next);setEngaged(false);write(next?1:0,false);}
 function down(e:ReactPointerEvent<HTMLButtonElement>){
  if(!e.isPrimary||e.button!==0||gesture.current)return;
  cancelAuto();
  suppressClick.current=false;
  const height=panel.current?.getBoundingClientRect().height||210;
  gesture.current={id:e.pointerId,y:e.clientY,start:open?1:0,value:open?1:0,travel:0,height};
  e.currentTarget.setPointerCapture(e.pointerId);setEngaged(true);
 }
 function move(e:ReactPointerEvent<HTMLButtonElement>){
  const g=gesture.current;if(!g||g.id!==e.pointerId)return;
  const dy=e.clientY-g.y;g.travel=Math.max(g.travel,Math.abs(dy));
  if(g.travel<3)return;
  g.value=clamp(g.start+dy/g.height);write(g.value,true);
 }
 function end(e:ReactPointerEvent<HTMLButtonElement>,cancel=false){
  const g=gesture.current;if(!g||g.id!==e.pointerId)return;
  gesture.current=null;
  if(g.travel>=3){suppressClick.current=true;settle(cancel?Boolean(g.start):g.value>=.5);}
  else{setEngaged(false);write(open?1:0,false);}
 }
 useEffect(()=>{
  const previous=lastDate.current;lastDate.current=dateKey;
  // Unfold once at the real local New Year; never reopen after a manual
  // dismissal or replay a ceremony after returning from a suspended tab.
  if(!previous.endsWith("-12-31")||!dateKey.endsWith("-01-01")||active!=="newYear"||open)return;
  const zone=browserTimeZone(),year=Number(dateKey.slice(0,4)),midnight=zonedNewYearMidnight(year,zone);
  const elapsed=seasonalEpochNow()-midnight;
  if(elapsed<0||elapsed>2000)return;
  setOpen(true);write(1,false);
  autoClose.current=window.setTimeout(()=>{setOpen(false);write(0,false);autoClose.current=0;},Math.max(0,FINALE_CLOCK_IN-elapsed));
 },[dateKey,active,open,now,write]);
 useEffect(()=>{
  const onKey=(e:KeyboardEvent)=>{if(e.key==="Escape"&&open){cancelAuto();setOpen(false);write(0,false);}};
  window.addEventListener("keydown",onKey,true);
  return ()=>window.removeEventListener("keydown",onKey,true);
 },[open,write]);
 useEffect(()=>{
  const el=root.current;if(el)el.dataset.clockReady="true";
  return ()=>{if(el)delete el.dataset.clockReady;};
 },[]);
 useEffect(()=>()=>{window.clearTimeout(autoClose.current);const el=skin();if(el){el.style.removeProperty("--rf-clock-pull");delete el.dataset.clockDragging;}},[skin]);
 const greetingAt=face&&active==="newYear"&&face.month===1&&face.day===1&&face.hour===0&&face.minute===0&&face.second<19?
  zonedNewYearMidnight(face.year,browserTimeZone()):null;
 return <div ref={root} className={`rf-clock-dock ${styles.dock} ${standalone?styles.standalone:""}`} data-open={open?"true":"false"}>
  {standalone&&<svg className={styles.standaloneSkin} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
   <path d={HEADER_LIP_POINTS+" V-6 H0 Z"} className={styles.skinFill}/>
   <path d={HEADER_LIP_POINTS} className={styles.skinLine} vectorEffect="non-scaling-stroke"/>
  </svg>}
  <div ref={panel} id="rf-local-clock-panel" className={styles.panel} aria-hidden={!open&&!engaged}>
   {(open||engaged)&&<ClockFace face={face} roll={roll} greetingAt={greetingAt} now={now} animated={motion&&gates.ambientScene} enabled/>}
  </div>
  <button type="button" className={styles.handle} aria-label={open?"Recolher relógio":"Puxar para abrir o relógio"}
   aria-expanded={open} aria-controls="rf-local-clock-panel" title={open?"Recolher relógio":"Arraste para abrir o relógio"}
   onPointerDown={down} onPointerMove={move} onPointerUp={e=>end(e)} onPointerCancel={e=>end(e,true)}
   onLostPointerCapture={e=>end(e,true)} onClick={e=>{
    if(suppressClick.current&&e.detail!==0){suppressClick.current=false;return;}
    cancelAuto();suppressClick.current=false;settle(!open);
   }}><span aria-hidden="true"/></button>
 </div>;
}
