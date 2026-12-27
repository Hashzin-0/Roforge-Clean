"use client";

import {useEffect, useRef, useState} from "react";
import {readVisualPreferences, type CursorPet} from "@/lib/visual-preferences";
import {drawPetTarget, playPetCall, silhouettePath, targetForPet, trackStroke, type Point} from "@/lib/cat-cursor/interactions";
import type {CatFrame} from "@/lib/cat-cursor/runtime";

type Mode = "parked" | "following" | "returning" | "reaction";
const clamp=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,v));
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;

/** The drawing is decorative; only the current, painted silhouette accepts gestures. */
export function CursorPetEffect() {
 const canvasRef=useRef<HTMLCanvasElement>(null);
 const hitRef=useRef<SVGPathElement>(null);
 const [pet,setPet]=useState<CursorPet>("off");
 useEffect(()=>{
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  const sync=()=>{const p=readVisualPreferences();setPet(p.motion&&!reduced.matches?p.cursorPet:"off");};
  sync();
  reduced.addEventListener("change",sync);
  window.addEventListener("storage",sync);
  window.addEventListener("roforge-visual-preferences",sync);
  return ()=>{
   reduced.removeEventListener("change",sync);
   window.removeEventListener("storage",sync);
   window.removeEventListener("roforge-visual-preferences",sync);
  };
 },[]);

 useEffect(()=>{
  if(pet==="off")return;
  const drawing=canvasRef.current,shape=hitRef.current,paint=drawing?.getContext("2d");
  if(!drawing||!shape||!paint)return;
  const canvas:HTMLCanvasElement=drawing,hit:SVGPathElement=shape,context:CanvasRenderingContext2D=paint;
  let disposed=false;
  let cleanup:(()=>void)|undefined;
  void import("@/lib/cat-cursor/runtime").then(({createCatRuntime})=>{
   if(disposed)return;
   const {CatRig,CatClips,CatController}=createCatRuntime();
   const coat=CatRig.COATS[pet];
   if(!coat)return;
   CatRig.coat=pet;CatClips.animal=coat.animal||"cat";
   let width=0,height=0,frame=0,last=0;
   let mode:Mode="parked";
   let target:Point|null=null;
   let shown:CatFrame|null=null;
   let returning:{at:number;from:CatFrame}|null=null;
   let waking:{at:number;from:CatFrame}|null=null;
   let activeTouch:number|null=null;
   let gesture:{id:number;start:Point;moved:boolean;peek:boolean}|null=null;
   let reaction:{pos:CatFrame;peek:boolean;until:number;at:number}|null=null;
   let timer:ReturnType<typeof setTimeout>|undefined;
   let audio:AudioContext|undefined;
   const kind=targetForPet(pet);
   const controller=CatController.create({x:0,y:0,scale:.65,reducedMotion:false});
   const schedule=()=>{if(!frame&&!document.hidden)frame=requestAnimationFrame(draw);};
   const state=(next:Mode)=>{
    if(mode!==next){mode=next;canvas.dataset.cursorPetState=next;}
   };
   canvas.dataset.cursorPetState=mode;
   const resize=()=>{
    const rect=canvas.getBoundingClientRect();
    width=rect.width;height=rect.height;
    const ratio=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
    context.setTransform(ratio,0,0,ratio,0,0);
    controller.setBounds(width,height);schedule();
   };
   function peek(model:CatFrame):CatFrame{
    const pose={...model.pose,root:{...model.pose.root,yaw:Math.PI/2}};
    const head=CatRig.project(CatRig.solve(pose).head);
    return {pose,scale:model.scale,x:6-head.x*model.scale,y:Math.max(20,height-42)-head.y*model.scale};
   }
   function draw(time:number){
    frame=0;
    if(document.hidden){last=0;return;}
    const dt=last?Math.min((time-last)/1000,.05):1/60;last=time;
    const live=controller.update(dt,time);
    let model=live,headOnly=false;
    if(mode==="returning"&&returning){
     const progress=clamp((time-returning.at)/410,0,1),fade=1-(1-progress)**3;
     const from=returning.from,to=peek(live);
     const angle=Math.atan2(Math.sin(to.pose.root.yaw-from.pose.root.yaw),Math.cos(to.pose.root.yaw-from.pose.root.yaw));
     model={...live,x:lerp(from.x,to.x,fade),y:lerp(from.y,to.y,fade),pose:{...live.pose,root:{...live.pose.root,yaw:from.pose.root.yaw+fade*angle}}};
     if(progress>=1){returning=null;state("parked");model=to;headOnly=true;}
    }else if(mode==="parked"){
     model=peek(live);headOnly=true;
    }else if(mode==="reaction"&&reaction){
     headOnly=reaction.peek;
     model=headOnly?peek(live):{...live,x:reaction.pos.x,y:reaction.pos.y};
     if(!gesture&&time>=reaction.until){
      if(headOnly){reaction=null;state("parked");}
      else startPark(time);
     }
    }else if(waking){
     const progress=clamp((time-waking.at)/235,0,1),fade=1-(1-progress)**3;
     model={...live,x:lerp(waking.from.x,live.x,fade),y:lerp(waking.from.y,live.y,fade)};
     if(progress>=1)waking=null;
    }
    shown=model;
    context.clearRect(0,0,width,height);
    if(target&&mode==="following")drawPetTarget(context,target,kind);
    CatRig.draw(context,model.pose,{
     x:model.x,y:model.y,scale:model.scale,coat:pet,view:[0,0,width,height],
     headOnly,shadow:!headOnly,
     onSilhouette(rings){hit.setAttribute("d",silhouettePath(rings));}
    });
    hit.setAttribute("transform",`translate(${model.x} ${model.y}) scale(${model.scale})`);
    if(mode!=="parked")schedule();else last=0;
   }
   function startPark(at=performance.now()){
    clearTimeout(timer);target=null;reaction=null;waking=null;
    if(mode==="parked")return;
    if(!shown){state("parked");schedule();return;}
    controller.pointerLeave();returning={at,from:shown};state("returning");schedule();
   }
   function deferPark(ms:number){
    clearTimeout(timer);timer=setTimeout(()=>startPark(),ms);
   }
   function follow(x:number,y:number,lift:number){
    if(gesture)return;
    clearTimeout(timer);
    const time=performance.now();
    if(mode!=="following"&&shown)waking={at:time,from:shown};
    returning=null;reaction=null;
    target={x,y};state("following");
    controller.pointerMove(x,clamp(y-lift,0,height),time);schedule();
   }
   const onMouseMove=(e:PointerEvent)=>{
    if(e.pointerType==="touch"||activeTouch!==null||gesture||e.composedPath().includes(hit))return;
    follow(e.clientX,e.clientY,0);deferPark(1550);
   };
   const onMouseOut=(e:PointerEvent)=>{
    if(e.pointerType!=="touch"&&!e.relatedTarget&&!gesture&&mode==="following")deferPark(260);
   };
   // Touch events, not the pointer stream, keep sending positions during native panning.
   const onTouchStart=(e:TouchEvent)=>{
    if(e.composedPath().includes(hit)||gesture)return;
    if(e.touches.length!==1){if(activeTouch!==null){activeTouch=null;startPark();}return;}
    if(activeTouch!==null)return;
    const touch=e.changedTouches[0];
    if(touch){activeTouch=touch.identifier;follow(touch.clientX,touch.clientY,44);}
   };
   const onTouchMove=(e:TouchEvent)=>{
    if(activeTouch===null||gesture||e.touches.length!==1)return;
    const touch=Array.from(e.touches).find(t=>t.identifier===activeTouch);
    if(touch)follow(touch.clientX,touch.clientY,44);
   };
   const onTouchEnd=(e:TouchEvent)=>{
    if(activeTouch===null||!Array.from(e.changedTouches).some(t=>t.identifier===activeTouch))return;
    activeTouch=null;deferPark(260);
   };
   function play(){
    const volume=readVisualPreferences().feedbackVolume;
    if(volume<=0)return;
    try{
     const Audio=window.AudioContext||(window as Window&{webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
     if(!Audio)return;
     audio??=new Audio();
     const output=audio;
     if(output.state==="running")playPetCall(output,kind,volume);
     else void output.resume().then(()=>{if(!disposed&&output.state==="running")playPetCall(output,kind,volume);}).catch(()=>{});
    }catch{/* Audio is optional. The animation still runs. */}
   }
   const react=(peekOnly:boolean,stroke:boolean)=>{
    if(!shown)return;
    const time=performance.now();
    reaction={pos:shown,peek:peekOnly,until:time+(stroke?2700:1130),at:time};
    target=null;waking=null;returning=null;
    state("reaction");
    if(stroke)controller.trigger("purr360");
    else{controller.meow(.95);play();}
    schedule();
   };
   const petDown=(e:PointerEvent)=>{
    if(e.button!==0||!shown||gesture||activeTouch!==null)return;
    clearTimeout(timer);
    const keepHead=mode==="parked"||!!reaction?.peek;
    gesture={id:e.pointerId,start:{x:e.clientX,y:e.clientY},moved:false,peek:keepHead};
    hit.setPointerCapture(e.pointerId);
    reaction={pos:shown,peek:keepHead,until:Infinity,at:performance.now()};
    target=null;waking=null;returning=null;controller.pointerLeave();state("reaction");schedule();
   };
   const petMove=(e:PointerEvent)=>{
    if(!gesture||e.pointerId!==gesture.id)return;
    const point={x:e.clientX,y:e.clientY};
    if((!gesture.moved||reaction&&performance.now()-reaction.at>=2600)&&trackStroke(gesture.start,point,false)){
     gesture.moved=true;gesture.start=point;react(gesture.peek,true);
    }
   };
   const petUp=(e:PointerEvent)=>{
    const g=gesture;
    if(!g||g.id!==e.pointerId)return;
    gesture=null;
    if(e.type!=="pointerup"){startPark();return;}
    if(!g.moved){
     if(trackStroke(g.start,{x:e.clientX,y:e.clientY},false))react(g.peek,true);
     else react(g.peek,false);
    }else if(reaction)reaction.until=Math.max(reaction.until,performance.now()+350);
   };
   const petKey=(e:KeyboardEvent)=>{
    if(e.key!=="Enter"&&e.key!==" ")return;
    e.preventDefault();clearTimeout(timer);react(mode==="parked"||!!reaction?.peek,false);
   };
   const reset=()=>{
    gesture=null;activeTouch=null;clearTimeout(timer);returning=null;target=null;reaction=null;waking=null;
    controller.pointerLeave();state("parked");cancelAnimationFrame(frame);frame=0;last=0;schedule();
   };
   const passive={passive:true};
   resize();
   window.addEventListener("resize",resize);
   window.addEventListener("pointermove",onMouseMove,passive);
   window.addEventListener("pointerout",onMouseOut,passive);
   window.addEventListener("touchstart",onTouchStart,passive);
   window.addEventListener("touchmove",onTouchMove,passive);
   window.addEventListener("touchend",onTouchEnd,passive);
   window.addEventListener("touchcancel",onTouchEnd,passive);
   hit.addEventListener("pointerdown",petDown);
   hit.addEventListener("pointermove",petMove);
   hit.addEventListener("pointerup",petUp);
   hit.addEventListener("pointercancel",petUp);
   hit.addEventListener("lostpointercapture",petUp);
   hit.addEventListener("keydown",petKey);
   window.addEventListener("blur",reset);
   document.addEventListener("visibilitychange",reset);
   cleanup=()=>{
    cancelAnimationFrame(frame);clearTimeout(timer);hit.removeAttribute("d");controller.pointerLeave();
    context.clearRect(0,0,width,height);
    window.removeEventListener("resize",resize);
    window.removeEventListener("pointermove",onMouseMove);
    window.removeEventListener("pointerout",onMouseOut);
    window.removeEventListener("touchstart",onTouchStart);
    window.removeEventListener("touchmove",onTouchMove);
    window.removeEventListener("touchend",onTouchEnd);
    window.removeEventListener("touchcancel",onTouchEnd);
    hit.removeEventListener("pointerdown",petDown);
    hit.removeEventListener("pointermove",petMove);
    hit.removeEventListener("pointerup",petUp);
    hit.removeEventListener("pointercancel",petUp);
    hit.removeEventListener("lostpointercapture",petUp);
    hit.removeEventListener("keydown",petKey);
    window.removeEventListener("blur",reset);
    document.removeEventListener("visibilitychange",reset);
    if(audio)void audio.close().catch(()=>{});
   };
  }).catch(()=>{/* The effect must never interrupt navigation. */});
  return()=>{disposed=true;cleanup?.();};
 },[pet]);
 if(pet==="off")return null;
 const layer={position:"fixed",inset:0,width:"100vw",height:"100dvh",pointerEvents:"none"} as const;
 return <>
  <canvas ref={canvasRef} aria-hidden="true" style={{...layer,zIndex:90}} />
  <svg style={{...layer,zIndex:91,touchAction:"none",overflow:"hidden",userSelect:"none"}}>
   <path ref={hitRef} tabIndex={0} role="button" aria-label="Interagir com o mascote" fill="transparent" style={{pointerEvents:"fill",touchAction:"none",cursor:"pointer"}}/>
  </svg>
 </>;
}
