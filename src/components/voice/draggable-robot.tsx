"use client";
import {useCallback,useEffect,useImperativeHandle,useRef,useState,type PointerEvent,type RefObject} from "react";
import type {GuideRobot,GuideRect} from "@/lib/voice/page-guide";
import {guidePosition} from "@/lib/voice/guide-contract";
import {VoiceSkybox,type VoiceSkyboxMessage} from "./voice-skybox";
import {RobotHead} from "./robot-head";
import type {VoiceState} from "@/lib/voice/live-config";

type Position={x:number;y:number};
const DESKTOP_SIZE=92, MOBILE_SIZE=72, GAP=12, KEY="roforge.robot.position";
function robotSize(){return window.matchMedia("(max-width: 700px)").matches?MOBILE_SIZE:DESKTOP_SIZE;}
function clampPosition(p:Position):Position{
 const SIZE=robotSize();
 return {x:Math.max(0,Math.min(p.x,window.innerWidth-SIZE)),y:Math.max(0,Math.min(p.y,window.innerHeight-SIZE))};
}
export function DraggableRobot({visible,status,onActivate,label,skyboxMessage,onDismissSkybox,guideRef,onManualMove}:{visible:boolean;status:VoiceState;onActivate:()=>void;label:string;skyboxMessage?:VoiceSkyboxMessage|null;onDismissSkybox?:()=>void;guideRef?:RefObject<GuideRobot|null>;onManualMove?:()=>void}){
 const [position,setPosition]=useState<Position|null>(null);
 const [size,setSize]=useState(DESKTOP_SIZE);
 const rootRef=useRef<HTMLDivElement>(null);
 const positionRef=useRef<Position|null>(null);
 const travel=useRef<((arrived:boolean)=>void)|null>(null);
 const place=useCallback((p:Position)=>{positionRef.current=p;setPosition(p);},[]);
 const rotationYRef=useRef(0);
 const frameRef=useRef<number|null>(null);
 const [dragging,setDragging]=useState(false);
 const gesture=useRef<{id:number;start:Position;origin:Position;moved:boolean}|null>(null);
 const suppressClick=useRef(false);
 useEffect(()=>{
  const restore=()=>{
   const SIZE=robotSize();
   setSize(SIZE);
   let saved:Position|null=null;
   try{const raw=localStorage.getItem(KEY);if(raw){const p=JSON.parse(raw) as Partial<Position>;if(typeof p.x==="number"&&Number.isFinite(p.x)&&typeof p.y==="number"&&Number.isFinite(p.y))saved={x:p.x,y:p.y};}}catch{/* Storage may be unavailable. */}
   place(saved?clampPosition(saved):clampPosition({x:window.innerWidth-SIZE-GAP,y:window.innerHeight-SIZE-GAP}));
  };
  restore();
  const resize=()=>{travel.current?.(false);setSize(robotSize());if(positionRef.current)place(clampPosition(positionRef.current));};
  window.addEventListener("resize",resize);
  return()=>window.removeEventListener("resize",resize);
 },[place]);
 // Rotate the projected model around its own Y axis. The outer motion handles translation and scale.
 useEffect(()=>{
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  const animate=()=>{
   if(frameRef.current!==null)cancelAnimationFrame(frameRef.current);
   if(reduced.matches||document.documentElement.dataset.motion==="off"){rotationYRef.current=0;return;}
   const start=performance.now(),duration=visible?1450:1000;
   const tick=(now:number)=>{
    const progress=Math.min(1,(now-start)/duration);
    const phase=visible?progress:Math.min(1,progress/0.68);
    const eased=visible?1-Math.pow(1-phase,3):Math.pow(phase,2);
    if(!travel.current)rotationYRef.current=(visible?-1:1)*Math.PI*6*eased;
    if(progress<1)frameRef.current=requestAnimationFrame(tick);
    else{rotationYRef.current=0;frameRef.current=null;}
   };
   frameRef.current=requestAnimationFrame(tick);
  };
  animate();
  reduced.addEventListener("change",animate);
  return()=>{if(frameRef.current!==null)cancelAnimationFrame(frameRef.current);reduced.removeEventListener("change",animate);};
 },[visible]);
 // The robot stays mounted. Only its fixed position is written per frame; React
 // reconciles once on arrival/cancellation. Manual dragging always wins.
 useImperativeHandle(guideRef,()=>({
  moveTo:(getRect:GuideRect,signal:AbortSignal)=>new Promise<boolean>(resolve=>{
   travel.current?.(false);
   const root=rootRef.current,from=positionRef.current;
   if(!root||!from||!visible||signal.aborted){resolve(false);return;}
   const destination=()=>{
    const r=getRect();if(!r)return null;
    const header=document.querySelector<HTMLElement>(".site-layout-header");
    const hr=header?.getBoundingClientRect();
    const top=hr&&hr.top<=1&&hr.bottom>0 ? Math.min(hr.bottom+4,window.innerHeight/3) : 0;
    return clampPosition(guidePosition(r,robotSize(),{width:window.innerWidth,height:window.innerHeight,top}));
   };
   const initial=destination();if(!initial){resolve(false);return;}
   const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches||document.documentElement.dataset.motion==="off";
   const duration=reduced?0:Math.max(550,Math.min(1900,450+Math.hypot(initial.x-from.x,initial.y-from.y)*1.25));
   const start=performance.now();
   let frame=0,last=from,finished=false;
   const abort=()=>finish(false);
   const finish=(arrived:boolean)=>{
    if(finished)return;finished=true;cancelAnimationFrame(frame);
    signal.removeEventListener("abort",abort);
    travel.current=null;rotationYRef.current=0;
    root.removeAttribute("data-guiding");root.setAttribute("data-guided","");
    root.style.removeProperty("--gui-travel-bob");root.style.removeProperty("--gui-travel-tilt");
    place(last);resolve(arrived);
   };
   travel.current=finish;root.setAttribute("data-guiding","");signal.addEventListener("abort",abort,{once:true});
   const tick=(now:number)=>{
    if(signal.aborted){finish(false);return;}
    const to=destination();if(!to){finish(false);return;}
    const t=duration?Math.min(1,Math.max(0,(now-start)/duration)):1;
    const ease=t*t*(3-2*t),arc=Math.sin(Math.PI*t)*Math.min(42,Math.abs(to.x-from.x)*.12);
    last=clampPosition({x:from.x+(to.x-from.x)*ease,y:from.y+(to.y-from.y)*ease-arc});
    root.style.left=last.x+"px";root.style.top=last.y+"px";root.style.right="auto";root.style.bottom="auto";
    const gait=Math.sin((now-start)*.018)*Math.sin(Math.PI*t);
    root.style.setProperty("--gui-travel-bob",(-Math.abs(gait)*3)+"px");
    root.style.setProperty("--gui-travel-tilt",(gait*2)+"deg");
    rotationYRef.current=(to.x>=from.x ? .48 : -.48)*Math.sin(Math.PI*t);
    if(t===1){finish(true);return;}
    frame=requestAnimationFrame(tick);
   };
   frame=requestAnimationFrame(tick);
  })
 }),[visible,place]);
 useEffect(()=>{
  if(!visible){travel.current?.(false);rootRef.current?.removeAttribute("data-guided");}
  return()=>{travel.current?.(false);};
 },[visible]);
 const down=(e:PointerEvent<HTMLButtonElement>)=>{
  if(e.button!==0)return;
  travel.current?.(false);onManualMove?.();
  const rect=e.currentTarget.getBoundingClientRect();
  gesture.current={id:e.pointerId,start:{x:e.clientX,y:e.clientY},origin:positionRef.current??{x:rect.left,y:rect.top},moved:false};
  suppressClick.current=false;
  e.currentTarget.setPointerCapture(e.pointerId);
 };
 const move=(e:PointerEvent<HTMLButtonElement>)=>{
  const g=gesture.current;if(!g||g.id!==e.pointerId)return;
  const dx=e.clientX-g.start.x,dy=e.clientY-g.start.y;
  if(!g.moved&&Math.hypot(dx,dy)<5)return;
  g.moved=true;setDragging(true);
  place(clampPosition({x:g.origin.x+dx,y:g.origin.y+dy}));
 };
 const finish=(e:PointerEvent<HTMLButtonElement>)=>{
  const g=gesture.current;if(!g||g.id!==e.pointerId)return;
  if(g.moved){
   suppressClick.current=true;
   const p=clampPosition({x:g.origin.x+e.clientX-g.start.x,y:g.origin.y+e.clientY-g.start.y});
   place(p);try{localStorage.setItem(KEY,JSON.stringify(p));}catch{/* Optional persistence. */}
  }
  gesture.current=null;setDragging(false);
 };
 const balloon=visible&&position&&skyboxMessage&&onDismissSkybox?(()=>{
  const width=Math.min(267,window.innerWidth-20);
  const anchor=position.x+size/2;
  const pageLeft=Math.max(10,Math.min(anchor-width/2,window.innerWidth-width-10));
  return <VoiceSkybox key={skyboxMessage.id} message={skyboxMessage} dismiss={onDismissSkybox}
   left={pageLeft-position.x} below={position.y<118} tail={Math.max(12,Math.min(width-12,anchor-pageLeft))}/>;
 })():null;
 return <div ref={rootRef} className={"floating-robot"+(visible?" is-visible":" is-hidden")+(dragging?" is-dragging":"")} style={{width:size,height:size,...(position?{left:position.x,top:position.y,right:"auto",bottom:"auto"}:{})}} aria-hidden={!visible}>
  {balloon}
  <div className="floating-robot-motion">
   <button type="button" className="floating-robot-trigger" tabIndex={visible?0:-1} aria-label={label+" · arraste para mover"} onKeyDown={e=>{
    const delta:Record<string,Position>={ArrowLeft:{x:-12,y:0},ArrowRight:{x:12,y:0},ArrowUp:{x:0,y:-12},ArrowDown:{x:0,y:12}};
    const d=delta[e.key];if(!d||!position)return;
    e.preventDefault();const next=clampPosition({x:position.x+d.x,y:position.y+d.y});
    place(next);try{localStorage.setItem(KEY,JSON.stringify(next));}catch{/* Optional persistence. */}
   }} onPointerDown={down} onPointerMove={move} onPointerUp={finish} onPointerCancel={()=>{gesture.current=null;setDragging(false);}} onLostPointerCapture={()=>{gesture.current=null;setDragging(false);}} onClick={()=>{if(suppressClick.current){suppressClick.current=false;return;}onActivate();}}>
    <RobotHead state={status} size={size} rotationYRef={rotationYRef}/>
   </button>
  </div>
 </div>;
}
