"use client";
import {useCallback,useEffect,useRef,useState,type CSSProperties,type PointerEvent as ReactPointerEvent} from "react";
import {createPortal} from "react-dom";
import {browserTimeZone,createUtcClock,type UtcClock} from "@/lib/utc-clock";
import {localClockFace} from "@/lib/header-clock";
import {useVisualExperience} from "@/lib/use-visual-experience";
import {HEADER_LIP_POINTS} from "./header-contour";
import {HeaderSkyClock} from "./header-sky-clock";
import styles from "./header-clock-dock.module.css";

const clamp=(n:number)=>Math.max(0,Math.min(1,n));

/** The synchronized clock runs only while the sky is visible. */
function useDockClock(enabled:boolean){
 const [time,setTime]=useState("--:--:--");
 const clockRef=useRef<UtcClock|null>(null);
 const now=useCallback(()=>clockRef.current?.now()??Date.now(),[]);
 useEffect(()=>{
  if(!enabled)return;
  const clock=createUtcClock({samples:1});clockRef.current=clock;let timer=0,dead=false;
  const tick=()=>{
   if(dead)return;
   const t=clock.now();
   if(!document.hidden)setTime(localClockFace(t,browserTimeZone()).time);
   window.clearTimeout(timer);timer=window.setTimeout(tick,Math.max(1,1000-t%1000));
  };
  const sync=()=>{if(!document.hidden){void clock.sync().then(()=>{if(!dead)tick();});tick();}
   else window.clearTimeout(timer);};
  tick();sync();
  const refresh=window.setInterval(sync,900000);
  document.addEventListener("visibilitychange",sync);window.addEventListener("pageshow",sync);
  return ()=>{dead=true;clock.dispose();if(clockRef.current===clock)clockRef.current=null;
   window.clearTimeout(timer);window.clearInterval(refresh);document.removeEventListener("visibilitychange",sync);
   window.removeEventListener("pageshow",sync);};
 },[enabled]);
 return {time,now};
}

/** A pull-tab beneath the shared header reveals the full-viewport sky clock.
 * The overlay is portaled so header stacking contexts cannot constrain it. */
export function HeaderClockDock({standalone=false}:{standalone?:boolean}){
 const handle=useRef<HTMLButtonElement>(null),layer=useRef<HTMLDivElement>(null),closeButton=useRef<HTMLButtonElement>(null);
 const gesture=useRef<{id:number;y:number;start:number;value:number;travel:number;height:number}|null>(null);
 const reveal=useRef(0),suppressClick=useRef(false),closeTimer=useRef(0);
 const [open,setOpen]=useState(false),[engaged,setEngaged]=useState(false),[closing,setClosing]=useState(false);
 const {time,now}=useDockClock(open||engaged||closing);
 const {motion,gates}=useVisualExperience();
 const animated=motion&&gates.ambientScene;
 const write=useCallback((value:number,dragging:boolean)=>{
  reveal.current=value;
  if(layer.current){
   layer.current.style.setProperty("--clock-reveal",String(value));
   layer.current.dataset.dragging=String(dragging);
  }
 },[]);
 const show=useCallback(()=>{
  window.clearTimeout(closeTimer.current);setClosing(false);setEngaged(false);setOpen(true);write(1,false);
 },[write]);
 const close=useCallback(()=>{
  setOpen(false);setEngaged(false);setClosing(true);write(0,false);
  window.clearTimeout(closeTimer.current);
  closeTimer.current=window.setTimeout(()=>setClosing(false),550);
  requestAnimationFrame(()=>handle.current?.focus({preventScroll:true}));
 },[write]);
 function down(e:ReactPointerEvent<HTMLButtonElement>){
  if(!e.isPrimary||e.button!==0||gesture.current)return;
  window.clearTimeout(closeTimer.current);setClosing(false);suppressClick.current=false;
  gesture.current={id:e.pointerId,y:e.clientY,start:0,value:0,travel:0,height:Math.max(240,window.innerHeight-e.clientY)};
  e.currentTarget.setPointerCapture(e.pointerId);setEngaged(true);write(0,true);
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
  if(g.travel>=3){
   suppressClick.current=true;
   if(!cancel&&g.value>=.35)show();
   else{setEngaged(false);setClosing(true);write(0,false);
    closeTimer.current=window.setTimeout(()=>setClosing(false),550);}
  }else{setEngaged(false);write(0,false);}
 }
 useEffect(()=>{
  if(!open)return;
  const root=document.documentElement,oldOverflow=root.style.overflow;
  root.style.overflow="hidden";
  closeButton.current?.focus({preventScroll:true});
  const onKey=(e:KeyboardEvent)=>{
   if(e.key==="Escape"){e.preventDefault();e.stopPropagation();close();}
   else if(e.key==="Tab"){e.preventDefault();closeButton.current?.focus();}
  };
  window.addEventListener("keydown",onKey,true);
  return ()=>{root.style.overflow=oldOverflow;window.removeEventListener("keydown",onKey,true);};
 },[open,close]);
 useEffect(()=>()=>window.clearTimeout(closeTimer.current),[]);
 const visible=open||engaged||closing;
 return <div className={`rf-clock-dock ${styles.dock} ${standalone?styles.standalone:""}`} data-open={open?"true":"false"}>
  {standalone&&<svg className={styles.standaloneSkin} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
   <path d={HEADER_LIP_POINTS+" V-6 H0 Z"} className={styles.skinFill}/>
   <path d={HEADER_LIP_POINTS} className={styles.skinLine} vectorEffect="non-scaling-stroke"/>
  </svg>}
  <button ref={handle} type="button" className={styles.handle} aria-label="Abrir relógio celeste em tela cheia"
   aria-expanded={open} aria-haspopup="dialog" aria-controls={visible?"rf-local-clock-panel":undefined}
   title="Arraste para abrir o relógio" onPointerDown={down} onPointerMove={move}
   onPointerUp={e=>end(e)} onPointerCancel={e=>end(e,true)} onLostPointerCapture={e=>end(e,true)}
   onClick={e=>{if(suppressClick.current&&e.detail!==0){suppressClick.current=false;return;}suppressClick.current=false;show();}}>
   <span aria-hidden="true"/>
  </button>
  {visible&&typeof document!=="undefined"&&createPortal(
   <div ref={layer} id="rf-local-clock-panel" className={styles.fullscreen}
    data-open={open?"true":"false"} data-dragging={engaged?"true":"false"}
    style={{"--clock-reveal":reveal.current} as CSSProperties}
    role={open?"dialog":undefined} aria-modal={open?true:undefined} aria-label={open?"Relógio celeste":undefined}
    aria-hidden={!open}>
    <HeaderSkyClock now={now} animated={animated} time={time}/>
    {open&&<button ref={closeButton} type="button" className={styles.close} onClick={close}
      aria-label="Fechar relógio celeste" title="Fechar relógio celeste"><span aria-hidden="true">×</span></button>}
   </div>,document.body)}
 </div>;
}
