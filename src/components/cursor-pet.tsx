"use client";

import {useEffect, useRef, useState} from "react";
import {readVisualPreferences, type CursorPet} from "@/lib/visual-preferences";
import {drawPetTarget, playPetCall, silhouettePath, targetForPet, trackStroke, type Point} from "@/lib/cat-cursor/interactions";
import {isControlTouch,mobilePetFrameMs,petBitmapBudget,petMarkerSize,petSprite,petSpritePosition,trackPetScroll,scrollContinuityMs,idleSceneReturnMs} from "@/lib/cat-cursor/render-budget";
import type {CatFrame} from "@/lib/cat-cursor/runtime";

type Mode = "parked" | "following" | "returning" | "reaction" | "pinned";
const clamp=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,v));
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;

/** The drawing is decorative; only the current, painted silhouette accepts gestures. */
export function CursorPetEffect() {
 const canvasRef=useRef<HTMLCanvasElement>(null);
 const markerRef=useRef<HTMLCanvasElement>(null);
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
  const drawing=canvasRef.current,shape=hitRef.current,marker=markerRef.current;
  const paint=drawing?.getContext("2d"),markerPaint=marker?.getContext("2d");
  if(!drawing||!shape||!paint||!marker||!markerPaint)return;
  const canvas=drawing,hit=shape,context=paint,targetCanvas=marker,targetContext=markerPaint;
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
   let activeTouch:{id:number;start:Point;dragged:boolean;control:boolean}|null=null;
   let lastTap:Point|null=null,pinned:Point|null=null;
   let pinnedForScroll=false;
   let scrollAt=-Infinity,scrollStarted=-Infinity;
   let wakeUntil=0;
   let restAt:number|null=null,restPhase:"sit"|"lie"|"sleep"="sit";
   let pointerSample:{x:number;y:number;lift:number;time:number}|null=null;
   let lastHitPath="";
   let ratio=0, pausedUntil=0;
   let touchMode=window.matchMedia("(pointer: coarse)").matches;
   let markerPosition:Point|null=null;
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
    width=window.visualViewport?.width??window.innerWidth;
    height=window.visualViewport?.height??window.innerHeight;
    const budget=petBitmapBudget(window.devicePixelRatio,touchMode);
    if(ratio!==budget.ratio){
     ratio=budget.ratio;
     canvas.width=budget.width;canvas.height=budget.height;
     targetCanvas.width=budget.marker;targetCanvas.height=budget.marker;
     context.setTransform(ratio,0,0,ratio,0,0);
     targetContext.setTransform(ratio,0,0,ratio,0,0);
     targetContext.clearRect(0,0,petMarkerSize,petMarkerSize);
     drawPetTarget(targetContext,{x:petMarkerSize/2,y:petMarkerSize/2},kind);
    }
    controller.setBounds(width,height);schedule();
   };
   const placeMarker=(point:Point|null)=>{
    if(point===markerPosition)return;
    if(!point){targetCanvas.style.visibility="hidden";}
    else{
     targetCanvas.style.transform="translate3d("+(point.x-petMarkerSize/2)+"px,"+(point.y-petMarkerSize/2)+"px,0)";
     if(!markerPosition)targetCanvas.style.visibility="visible";
    }
    markerPosition=point;
   };
   function peek(model:CatFrame):CatFrame{
    const pose={...model.pose,root:{...model.pose.root,yaw:Math.PI/2}};
    const head=CatRig.project(CatRig.solve(pose).head);
    return {pose,scale:model.scale,x:6-head.x*model.scale,y:Math.max(20,height-42)-head.y*model.scale};
   }
   function sit(at:number){
    restAt=at;restPhase="sit";controller.trigger("sit");canvas.dataset.cursorPetRest="sitting";
   }
   function draw(time:number){
    frame=0;
    if(document.hidden||time<pausedUntil){last=0;return;}
    if(touchMode&&last&&time-last<mobilePetFrameMs-2){schedule();return;}
    if(pointerSample){
     const sample=pointerSample;pointerSample=null;
     controller.pointerMove(sample.x,clamp(sample.y-sample.lift,0,height),sample.time);
    }
    const dt=last?Math.min((time-last)/1000,.05):1/60;last=time;
    if((mode==="parked"||mode==="pinned")&&time>=wakeUntil){
     if(restAt===null)sit(time);
     else if(restPhase==="sit"&&time-restAt>=830){
      restPhase="lie";canvas.dataset.cursorPetRest="settling";controller.trigger("lieDown");
     }else if(restPhase==="lie"&&time-restAt>=2960){
      restPhase="sleep";canvas.dataset.cursorPetRest="sleeping";controller.trigger("sleep");
     }
    }
    const live=controller.update(dt,time);
    let model=live,headOnly=false;
    if(mode==="returning"&&returning){
     const progress=clamp((time-returning.at)/410,0,1),fade=1-(1-progress)**3;
     const from=returning.from,to=peek(live);
     const angle=Math.atan2(Math.sin(to.pose.root.yaw-from.pose.root.yaw),Math.cos(to.pose.root.yaw-from.pose.root.yaw));
     model={...live,x:lerp(from.x,to.x,fade),y:lerp(from.y,to.y,fade),pose:{...live.pose,root:{...live.pose.root,yaw:from.pose.root.yaw+fade*angle}}};
     if(progress>=1){returning=null;state("parked");restAt=null;model=to;headOnly=true;}
    }else if(mode==="parked"){
     model=peek(live);headOnly=true;
    }else if(mode==="pinned"&&pinned){
     model={...live,x:pinned.x,y:pinned.y};
    }else if(mode==="reaction"&&reaction){
     headOnly=reaction.peek;
     model=headOnly?peek(live):{...live,x:reaction.pos.x,y:reaction.pos.y};
     if(!gesture&&time>=reaction.until){
      if(headOnly){reaction=null;state("parked");restAt=null;}
      else startPark(time);
     }
    }else if(waking){
     const progress=clamp((time-waking.at)/235,0,1),fade=1-(1-progress)**3;
     model={...live,x:lerp(waking.from.x,live.x,fade),y:lerp(waking.from.y,live.y,fade)};
     if(progress>=1)waking=null;
    }
    shown=model;
    const origin=petSpritePosition(model.x,model.y);
    canvas.style.transform="translate3d("+origin.x+"px,"+origin.y+"px,0)";
    context.clearRect(0,0,petSprite.width,petSprite.height);
    placeMarker(mode==="following"?target:null);
    CatRig.draw(context,model.pose,{
     x:petSprite.anchorX,y:petSprite.anchorY,scale:model.scale,coat:pet,
     view:[0,0,petSprite.width,petSprite.height],
     headOnly,shadow:!headOnly,
     onSilhouette(rings){
      const path=silhouettePath(rings);
      if(path!==lastHitPath){hit.setAttribute("d",path);lastHitPath=path;}
     }
    });
    hit.setAttribute("transform",`translate(${model.x} ${model.y}) scale(${model.scale})`);
    const settling=(mode==="parked"||mode==="pinned")&&(time<wakeUntil||restAt===null||time-restAt<3600);
    if((mode!=="parked"&&mode!=="pinned")||settling)schedule();else last=0;
   }
   function startPark(at=performance.now()){
    clearTimeout(timer);target=null;reaction=null;waking=null;pinned=null;pinnedForScroll=false;pointerSample=null;wakeUntil=0;placeMarker(null);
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
    returning=null;reaction=null;pinned=null;pinnedForScroll=false;restAt=null;wakeUntil=0;delete canvas.dataset.cursorPetRest;
    target={x,y};state("following");
    pointerSample={x,y,lift,time};schedule();
   }
   const settleChase=()=>{
    if(mode!=="following"||!shown)return;
    pinned={x:shown.x,y:shown.y};pinnedForScroll=false;
    target=null;placeMarker(null);pointerSample=null;waking=null;restAt=null;wakeUntil=0;
    controller.pointerLeave();state("pinned");last=0;schedule();
    // The pet rests where the chase ended before going back to the edge.
    deferPark(idleSceneReturnMs);
   };
   const deferChaseRest=(ms:number)=>{clearTimeout(timer);timer=setTimeout(settleChase,ms);};
   const onMouseMove=(e:PointerEvent)=>{
    if(e.pointerType==="touch"||activeTouch!==null||gesture||e.composedPath().includes(hit))return;
    follow(e.clientX,e.clientY,0);deferPark(1550);
   };
   const onMouseOut=(e:PointerEvent)=>{
    if(e.pointerType!=="touch"&&!e.relatedTarget&&!gesture&&mode==="following")deferPark(260);
   };
   const pauseForControl=()=>{
    if(mode==="parked"&&restPhase==="sleep")return;
    activeTouch=null;pointerSample=null;
    clearTimeout(timer);cancelAnimationFrame(frame);frame=0;last=0;
    pausedUntil=performance.now()+240;
    canvas.style.visibility="hidden";placeMarker(null);hit.removeAttribute("d");lastHitPath="";
    returning=null;target=null;reaction=null;waking=null;pinned=null;
    controller.pointerLeave();state("parked");
    timer=setTimeout(()=>{canvas.style.visibility="";schedule();},245);
   };
   // Touch events survive native panning; a real scroll is confirmed by a scroll event.
   // Clicking a real control never wakes or moves the pet by itself.
   const onTouchStart=(e:TouchEvent)=>{
    const path=e.composedPath();
    if(path.includes(hit)||gesture)return;
    if(e.touches.length!==1){if(activeTouch){activeTouch=null;startPark();}return;}
    if(activeTouch)return;
    const control=isControlTouch(path,(node,selector)=>node instanceof Element&&node.matches(selector));
    if(control&&mode!=="pinned")pauseForControl();
    const touch=e.changedTouches[0];
    if(touch){
     if(!touchMode){touchMode=true;resize();}
     activeTouch={id:touch.identifier,start:{x:touch.clientX,y:touch.clientY},dragged:false,control};
    }
   };
   const onTouchMove=(e:TouchEvent)=>{
    if(!activeTouch||gesture||e.touches.length!==1)return;
    const touch=e.touches[0];
    if(!touch||touch.identifier!==activeTouch.id)return;
    const point={x:touch.clientX,y:touch.clientY};
    if(!trackStroke(activeTouch.start,point,activeTouch.dragged,8))return;
    activeTouch.dragged=true;
    if(activeTouch.control||mode==="pinned"&&performance.now()-scrollAt<150)return;
    if(performance.now()<pausedUntil){pausedUntil=0;canvas.style.visibility="";}
    follow(point.x,point.y,44);deferChaseRest(800);
   };
   const onScroll=()=>{
    if(!touchMode||gesture)return;
    const now=performance.now();
    if(!activeTouch?.dragged&&now-scrollAt>scrollContinuityMs)return;
    const span=trackPetScroll(now,scrollAt,scrollStarted);
    scrollStarted=span.start;scrollAt=now;
    if(span.exhausted){
     if(mode==="pinned"||mode==="following")startPark(now);
     return;
    }
    if(mode!=="pinned"||!pinnedForScroll){
     pinned=lastTap??activeTouch?.start??null;
     if(!pinned)return;
     clearTimeout(timer);canvas.style.visibility="";pausedUntil=0;pointerSample=null;returning=null;waking=null;reaction=null;
     restAt=null;delete canvas.dataset.cursorPetRest;
     controller.pointerLeave();target=null;placeMarker(null);pinnedForScroll=true;state("pinned");last=0;wakeUntil=0;schedule();deferPark(idleSceneReturnMs);
    }
   };
   const wakeHere=()=>{
    if(mode!=="pinned")return;
    const now=performance.now();
    scrollStarted=-Infinity;scrollAt=-Infinity;pinnedForScroll=false;restAt=null;
    wakeUntil=now+2850;
    canvas.dataset.cursorPetRest="waking";
    controller.trigger("wake");
    last=0;schedule();deferPark(idleSceneReturnMs);
   };
   const onTouchEnd=(e:TouchEvent)=>{
    if(!activeTouch)return;
    for(let i=0;i<e.changedTouches.length;i++){
     const touch=e.changedTouches[i];
     if(touch.identifier!==activeTouch.id)continue;
     const dragged=activeTouch.dragged;
     const wasControl=activeTouch.control;
     if(!dragged&&e.type==="touchend")lastTap={x:touch.clientX,y:touch.clientY};
     activeTouch=null;
     if(dragged&&mode==="following")deferChaseRest(360);
     if(!dragged&&e.type==="touchend"&&mode==="pinned"){
      // Give tab/robot updates a frame first, without moving the pet.
      if(wasControl){clearTimeout(timer);timer=setTimeout(wakeHere,240);}
      else wakeHere();
     }
     break;
    }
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
    target=null;waking=null;returning=null;pinned=null;restAt=null;wakeUntil=0;delete canvas.dataset.cursorPetRest;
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
    gesture=null;activeTouch=null;clearTimeout(timer);returning=null;target=null;reaction=null;waking=null;pointerSample=null;pausedUntil=0;pinned=null;pinnedForScroll=false;restAt=null;wakeUntil=0;scrollAt=-Infinity;scrollStarted=-Infinity;
    canvas.style.visibility="";placeMarker(null);
    controller.pointerLeave();state("parked");cancelAnimationFrame(frame);frame=0;last=0;schedule();
   };
   const passive={passive:true};
   resize();
   window.addEventListener("resize",resize);
   window.visualViewport?.addEventListener("resize",resize);
   window.addEventListener("pointermove",onMouseMove,passive);
   window.addEventListener("pointerout",onMouseOut,passive);
   window.addEventListener("touchstart",onTouchStart,passive);
   window.addEventListener("touchmove",onTouchMove,passive);
   window.addEventListener("touchend",onTouchEnd,passive);
   window.addEventListener("touchcancel",onTouchEnd,passive);
   document.addEventListener("scroll",onScroll,{capture:true,passive:true});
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
    context.clearRect(0,0,petSprite.width,petSprite.height);placeMarker(null);
    window.removeEventListener("resize",resize);
    window.visualViewport?.removeEventListener("resize",resize);
    window.removeEventListener("pointermove",onMouseMove);
    window.removeEventListener("pointerout",onMouseOut);
    window.removeEventListener("touchstart",onTouchStart);
    window.removeEventListener("touchmove",onTouchMove);
    window.removeEventListener("touchend",onTouchEnd);
    window.removeEventListener("touchcancel",onTouchEnd);
    document.removeEventListener("scroll",onScroll,true);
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
  <canvas ref={canvasRef} aria-hidden="true" style={{position:"fixed",top:0,left:0,width:petSprite.width,height:petSprite.height,pointerEvents:"none",zIndex:90}} />
  <canvas ref={markerRef} aria-hidden="true" style={{position:"fixed",top:0,left:0,width:petMarkerSize,height:petMarkerSize,pointerEvents:"none",visibility:"hidden",zIndex:90}} />
  <svg style={{...layer,zIndex:91,touchAction:"none",overflow:"hidden",userSelect:"none"}}>
   <path ref={hitRef} tabIndex={0} role="button" aria-label="Interagir com o mascote" fill="transparent" style={{pointerEvents:"fill",touchAction:"none",cursor:"pointer"}}/>
  </svg>
 </>;
}
