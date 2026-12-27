"use client";

import {useEffect, useRef, useState} from "react";
import {readVisualPreferences, type CursorPet} from "@/lib/visual-preferences";
import {drawPetTarget, playPetCall, silhouettePath, targetForPet, trackStroke, type Point} from "@/lib/cat-cursor/interactions";
import {isControlTouch,mobilePetInterval,petBitmapBudget,controlTapDelayMs,petMarkerSize,petSprite,petSpritePosition,trackPetScroll,scrollContinuityMs,idleSceneReturnMs} from "@/lib/cat-cursor/render-budget";
import {advancePet,trailBehind,trailGoal,pawForPress,petChaseReach,petHoldMs,type PawSide} from "@/lib/cat-cursor/travel";
import type {CatFrame} from "@/lib/cat-cursor/runtime";

type Mode = "parked" | "following" | "returning" | "reaction" | "pinned" | "pinning";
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
   let target:Point|null=null,trail:Point|null=null,lastDragAim:Point|null=null;
   let shown:CatFrame|null=null;
   let parkAnchor:Point|null=null,pinTarget:Point|null=null;
   let settleRequested=false;
   let pawQueued:PawSide|null=null;
   let lastPawAt=0;
   let aimSamples:{point:Point;time:number}[]=[];
   let mouseDown:{button:number;at:number;point:Point;held:boolean}|null=null;
   let multiTouch:{count:number;point:Point;origins:Map<number,Point>;dragged:boolean;control:boolean}|null=null;
   let holdTimer:ReturnType<typeof setTimeout>|undefined;
   let activeTouch:{id:number;start:Point;dragged:boolean;control:boolean;scrolled:boolean;held:boolean;at:number}|null=null;
   let lastTap:Point|null=null,pinned:Point|null=null;
   let pinnedForScroll=false,scrollParked=false;
   let scrollAt=-Infinity,scrollStarted=-Infinity,lastInteractionAt:number|null=null;
   let wakeUntil=0;
   let restAt:number|null=null,restPhase:"sit"|"lie"|"sleep"="sit";
   let lastHitPath="";
   let ratio=0,paintMs=0;
   let touchMode=window.matchMedia("(pointer: coarse)").matches;
   let markerPosition:Point|null=null;
   let gesture:{id:number;start:Point;moved:boolean;peek:boolean;at:number;held:boolean}|null=null;
   let reaction:{pos:CatFrame;peek:boolean;until:number;at:number}|null=null;
   let timer:ReturnType<typeof setTimeout>|undefined;
   let controlTap:ReturnType<typeof setTimeout>|undefined;
   let pendingDrag:ReturnType<typeof setTimeout>|undefined;
   let dragCandidate:Point|null=null;
   let audio:AudioContext|undefined;
   const kind=targetForPet(pet);
   const controller=CatController.create({x:0,y:0,scale:.65,reducedMotion:false});
   const schedule=()=>{if(!frame&&controlTap===undefined&&!document.hidden)frame=requestAnimationFrame(draw);};
   const state=(next:Mode)=>{
    if(mode!==next){mode=next;canvas.dataset.cursorPetState=next;}
   };
   canvas.dataset.cursorPetState=mode;
   const resize=()=>{
    width=window.visualViewport?.width??window.innerWidth;
    const nextHeight=window.visualViewport?.height??window.innerHeight;
    if(parkAnchor)parkAnchor={...parkAnchor,y:parkAnchor.y+nextHeight-height};
    height=nextHeight;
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
   function parkPoint(model:CatFrame):Point{
    if(!parkAnchor){
     const pose={...model.pose,root:{...model.pose.root,yaw:Math.PI/2}};
     const head=CatRig.project(CatRig.solve(pose).head);
     parkAnchor={x:6-head.x*model.scale,y:Math.max(20,height-42)-head.y*model.scale};
    }
    return parkAnchor;
   }
   const queueAim=(point:Point,time:number)=>{
    if(aimSamples.length===14)aimSamples.shift();
    aimSamples.push({point,time});
   };
   const parkFacing=(frame:CatFrame,weight=1):CatFrame=>{
    const yaw=frame.pose.root.yaw,d=Math.PI/2-yaw;
    return {...frame,pose:{...frame.pose,root:{...frame.pose.root,yaw:yaw+Math.atan2(Math.sin(d),Math.cos(d))*weight}}};
   };
   function finishPin(point:Point,scroll:boolean){
    pinned=point;pinTarget=null;target=null;trail=null;lastDragAim=null;aimSamples=[];settleRequested=false;
    controller.pointerLeave();placeMarker(null);restAt=null;wakeUntil=0;pinnedForScroll=scroll;
    state("pinned");deferIdlePark();
   }
   function sit(at:number){
    restAt=at;restPhase="sit";controller.trigger("sit");canvas.dataset.cursorPetRest="sitting";
   }
   function draw(time:number){
    frame=0;
    if(document.hidden){last=0;return;}
    if(touchMode&&last&&time-last<mobilePetInterval(paintMs)-2){schedule();return;}
    const drawStart=performance.now();
    if(aimSamples.length){
     for(const sample of aimSamples)controller.pointerMove(sample.point.x,sample.point.y,sample.time);
     aimSamples=[];
    }
    const dt=last?Math.min((time-last)/1000,.084):1/60;last=time;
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
    const originPoint=shown??parkPoint(live);
    if(mode==="returning"){
     const end=parkPoint(live),step=advancePet(originPoint,end,dt);
     model={...live,...step.point};
     model=parkFacing(model,1-clamp(Math.hypot(end.x-model.x,end.y-model.y)/56,0,1));
     if(step.arrived){state("parked");restAt=null;headOnly=true;controller.pointerLeave();}
    }else if(mode==="parked"){
     const end=parkPoint(live),step=advancePet(originPoint,end,dt);
     model=parkFacing({...live,...step.point});headOnly=step.arrived;
    }else if(mode==="pinning"&&pinTarget){
     const step=advancePet(originPoint,pinTarget,dt);
     model={...live,...step.point};
     if(step.arrived)finishPin(step.point,true);
    }else if(mode==="following"&&target){
     const special=live.state==="spinFall"||live.state==="purr360";
     const aim=trail?trailGoal(target,trail):target;
     const goal={x:clamp(aim.x,0,width),y:clamp(aim.y,0,height)};
     const step=special?{point:originPoint,arrived:false}:advancePet(originPoint,goal,dt,trail?0:petChaseReach);
     model={...live,x:step.point.x,y:step.point.y};
     if(step.arrived&&pawQueued){
      const paw=pawQueued;pawQueued=null;lastPawAt=time;
      canvas.dataset.cursorPetPaw=paw;
      controller.press(paw,target.x,target.y,time);
     }
     if(step.arrived&&settleRequested&&!pawQueued&&time-lastPawAt>1000)finishPin(step.point,false);
    }else if(mode==="pinned"&&pinned){
     model={...live,...pinned};
    }else if(mode==="reaction"&&reaction){
     headOnly=reaction.peek;
     model={...live,x:reaction.pos.x,y:reaction.pos.y};
     if(headOnly)model=parkFacing(model);
     if(!gesture&&time>=reaction.until){
      if(headOnly){reaction=null;state("parked");restAt=null;}
      else{reaction=null;finishPin(model,false);}
     }
    }
    controller.setBodyPosition(model.x,model.y);
    if(live.state)canvas.dataset.cursorPetClip=live.state;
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
    if(touchMode)paintMs=lerp(paintMs,performance.now()-drawStart,.32);
    const settling=(mode==="parked"||mode==="pinned")&&(time<wakeUntil||restAt===null||time-restAt<3600);
    if((mode!=="parked"&&mode!=="pinned")||(mode==="parked"&&!headOnly)||settling)schedule();else last=0;
   }
   function startPark(at=performance.now()){
    clearTimeout(timer);target=null;reaction=null;pinned=null;pinTarget=null;pinnedForScroll=false;aimSamples=[];pawQueued=null;wakeUntil=0;placeMarker(null);
    if(mode==="parked"||mode==="returning")return;
    if(!shown){state("parked");schedule();return;}
    controller.pointerLeave();
    queueAim(parkPoint(shown),at);
    state("returning");schedule();
   }
   function deferPark(ms:number){
    clearTimeout(timer);timer=setTimeout(()=>{
     if(touchMode)scrollParked=true;
     startPark();
    },ms);
   }
   function deferIdlePark(){
    const now=performance.now();
    lastInteractionAt??=now;
    deferPark(Math.max(0,lastInteractionAt+idleSceneReturnMs-now));
   }
   function follow(x:number,y:number,dragging=false){
    if(gesture)return;
    clearTimeout(timer);
    const time=performance.now(),previous=mode;
    scrollParked=false;lastInteractionAt=time;
    if(previous!=="following"){
     if(previous==="parked"||previous==="pinned")controller.trigger("wake");
     pawQueued=null;
    }
    reaction=null;pinned=null;pinTarget=null;pinnedForScroll=false;restAt=null;wakeUntil=0;
    delete canvas.dataset.cursorPetRest;settleRequested=false;
    target={x,y};
    if(dragging){
     if(lastDragAim)trail=trailBehind(target,lastDragAim)??trail;
     lastDragAim=target;
    }else{trail=null;lastDragAim=null;}
    state("following");placeMarker(target);
    queueAim(target,time);schedule();
   }
   const settleChase=()=>{
    if(mode!=="following")return;
    settleRequested=true;schedule();
   };
   const deferChaseRest=(ms:number)=>{clearTimeout(timer);timer=setTimeout(settleChase,ms);};
   const onMouseMove=(e:PointerEvent)=>{
    if(e.pointerType==="touch"||activeTouch!==null||gesture||e.composedPath().includes(hit))return;
    if(mouseDown&&trackStroke(mouseDown.point,{x:e.clientX,y:e.clientY},false)){
     clearTimeout(holdTimer);mouseDown=null;
    }
    const samples=e.getCoalescedEvents?.()??[];
    if(samples.length>1&&mode==="following")for(const sample of samples.slice(-10,-1)){
     queueAim({x:sample.clientX,y:sample.clientY},sample.timeStamp);
    }
    follow(e.clientX,e.clientY);deferChaseRest(450);
   };
   const onMouseDown=(e:PointerEvent)=>{
    if(e.pointerType==="touch"||e.button>2||e.composedPath().includes(hit))return;
    const press={button:e.button,point:{x:e.clientX,y:e.clientY},at:performance.now(),held:false};
    mouseDown=press;
    if(e.button===0&&!isControlTouch(e.composedPath(),(node,selector)=>node instanceof Element&&node.matches(selector))){
     clearTimeout(holdTimer);
     holdTimer=setTimeout(()=>{
      if(mouseDown===press){press.held=true;acknowledgeTap(press.point,"both");}
     },petHoldMs);
    }
   };
   const onMouseUp=(e:PointerEvent)=>{
    const press=mouseDown;
    if(!press||e.pointerType==="touch"||e.button!==press.button)return;
    mouseDown=null;clearTimeout(holdTimer);
    if(press.held)return;
    const point={x:e.clientX,y:e.clientY};
    if(trackStroke(press.point,point,false))return;
    const paw=pawForPress(press.button,performance.now()-press.at);
    const action=()=>acknowledgeTap(point,paw);
    if(isControlTouch(e.composedPath(),(node,selector)=>node instanceof Element&&node.matches(selector)))afterControl(action);
    else action();
   };
   const onMouseOut=(e:PointerEvent)=>{
    if(e.pointerType!=="touch"&&!e.relatedTarget&&!gesture&&mode==="following")deferPark(260);
   };
   // Touch events remain passive. A tap on a control must not compete
   // with that control's first paint, but still counts as interaction.
   const onTouchStart=(e:TouchEvent)=>{
    const path=e.composedPath();
    if(path.includes(hit)||gesture)return;
    if(e.touches.length!==1){
     clearTimeout(holdTimer);
     const session=activeTouch;
     if(!multiTouch&&session&&!session.dragged&&!session.held){
      multiTouch={count:e.touches.length,point:session.start,origins:new Map(),dragged:false,control:session.control};
     }
     if(multiTouch){
      multiTouch.count=Math.max(multiTouch.count,e.touches.length);
      for(const touch of Array.from(e.touches))if(!multiTouch.origins.has(touch.identifier)){
       multiTouch.origins.set(touch.identifier,{x:touch.clientX,y:touch.clientY});
      }
     }
     activeTouch=null;cancelPendingDrag();
     if(mode==="following")deferChaseRest(150);
     return;
    }
    if(activeTouch)return;
    const control=isControlTouch(path,(node,selector)=>node instanceof Element&&node.matches(selector));
    if(controlTap!==undefined){clearTimeout(controlTap);controlTap=undefined;schedule();}
    const touch=e.changedTouches[0];
    if(touch){
     if(!touchMode){touchMode=true;resize();}
     const session={id:touch.identifier,start:{x:touch.clientX,y:touch.clientY},dragged:false,control,scrolled:false,held:false,at:performance.now()};
     activeTouch=session;lastDragAim=session.start;trail=null;
     if(!control)holdTimer=setTimeout(()=>{
      if(activeTouch===session&&!session.dragged&&!session.scrolled){
       session.held=true;lastTap=session.start;acknowledgeTap(session.start,"both");
      }
     },petHoldMs);
    }
   };
   const cancelPendingDrag=()=>{
    clearTimeout(pendingDrag);pendingDrag=undefined;dragCandidate=null;
   };
   const onTouchMove=(e:TouchEvent)=>{
    if(multiTouch){
     for(const touch of Array.from(e.touches)){
      const origin=multiTouch.origins.get(touch.identifier);
      if(origin&&trackStroke(origin,{x:touch.clientX,y:touch.clientY},false))multiTouch.dragged=true;
     }
     return;
    }
    if(!activeTouch||gesture||e.touches.length!==1)return;
    const touch=e.touches[0];
    if(!touch||touch.identifier!==activeTouch.id)return;
    const point={x:touch.clientX,y:touch.clientY};
    if(!trackStroke(activeTouch.start,point,activeTouch.dragged,8))return;
    activeTouch.dragged=true;clearTimeout(holdTimer);
    if(activeTouch.control||activeTouch.scrolled)return;
    // Across repeated swipes, let native scroll confirm a vertical pan
    // before interpreting it as a drag that wakes the pet.
    if((pinnedForScroll||scrollParked)&&Math.abs(point.y-activeTouch.start.y)>=Math.abs(point.x-activeTouch.start.x)){
     const session=activeTouch;
     dragCandidate=point;
     pendingDrag??=setTimeout(()=>{
      const next=dragCandidate;cancelPendingDrag();
      if(next&&activeTouch===session&&!session.scrolled){follow(next.x,next.y,true);deferChaseRest(800);}
     },95);
     return;
    }
    cancelPendingDrag();
    follow(point.x,point.y,true);deferChaseRest(800);
   };
   const onScroll=()=>{
    if(!touchMode||gesture)return;
    if(multiTouch){multiTouch.dragged=true;return;}
    const now=performance.now();
    if(!activeTouch?.dragged&&now-scrollAt>scrollContinuityMs)return;
    const span=trackPetScroll(now,scrollAt,scrollStarted);
    scrollStarted=span.start;scrollAt=now;
    if(activeTouch?.dragged){activeTouch.scrolled=true;cancelPendingDrag();}
    if(scrollParked)return;
    if(span.exhausted){
     scrollParked=true;
     if(mode==="pinned"||mode==="pinning"||mode==="following")startPark(now);
     return;
    }
    if((mode!=="pinned"&&mode!=="pinning")||!pinnedForScroll){
     const goal=lastTap??activeTouch?.start??null;
     if(!goal)return;
     clearTimeout(timer);clearTimeout(holdTimer);aimSamples=[];reaction=null;pawQueued=null;
     restAt=null;delete canvas.dataset.cursorPetRest;
     controller.pointerLeave();target=null;placeMarker(null);pinnedForScroll=true;
     pinTarget=goal;queueAim(goal,now);state("pinning");schedule();deferIdlePark();
    }
   };
   const acknowledgeTap=(point:Point,paw:PawSide)=>{
    scrollParked=false;lastInteractionAt=performance.now();scrollStarted=-Infinity;scrollAt=-Infinity;
    follow(point.x,point.y);pawQueued=paw;deferChaseRest(250);
   };
   function afterControl(action:()=>void){
    clearTimeout(controlTap);
    cancelAnimationFrame(frame);frame=0;last=0;
    controlTap=setTimeout(()=>{controlTap=undefined;action();},controlTapDelayMs);
   }
   const onTouchEnd=(e:TouchEvent)=>{
    if(multiTouch){
     if(e.type!=="touchend")multiTouch.dragged=true;
     if(!e.touches.length){
      const multi=multiTouch;multiTouch=null;
      if(!multi.dragged&&e.type==="touchend"){
       lastTap=multi.point;
       const action=()=>acknowledgeTap(multi.point,multi.count>=3?"both":"right");
       if(multi.control)afterControl(action);else action();
      }
     }
     return;
    }
    const session=activeTouch;
    if(!session)return;
    for(let i=0;i<e.changedTouches.length;i++){
     const touch=e.changedTouches[i];
     if(touch.identifier!==session.id)continue;
     const ended=e.type==="touchend",point={x:touch.clientX,y:touch.clientY};
     activeTouch=null;clearTimeout(holdTimer);cancelPendingDrag();
     if(session.dragged&&mode==="following")deferChaseRest(150);
     if(!session.dragged&&!session.scrolled&&!session.held&&ended){
      lastTap=point;
      const paw=pawForPress(0,performance.now()-session.at),action=()=>acknowledgeTap(point,paw);
      if(session.control)afterControl(action);else action();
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
   const react=(peekOnly:boolean,stroke:boolean,paw:PawSide="left")=>{
    if(!shown)return;
    const time=performance.now();
    reaction={pos:shown,peek:peekOnly,until:time+(stroke?2700:1130),at:time};
    lastInteractionAt=time;lastTap={x:shown.x,y:shown.y};scrollParked=false;target=null;pinTarget=null;aimSamples=[];pawQueued=null;pinned=null;restAt=null;wakeUntil=0;delete canvas.dataset.cursorPetRest;
    state("reaction");
    if(stroke)controller.trigger("purr360");
    else{
     const pos=shown;
     canvas.dataset.cursorPetPaw=paw;
     controller.press(paw,pos.x,pos.y,time);controller.meow(.95);play();
    }
    schedule();
   };
   const petDown=(e:PointerEvent)=>{
    if(e.button!==0||!shown||gesture||activeTouch!==null)return;
    clearTimeout(timer);clearTimeout(controlTap);controlTap=undefined;scrollParked=false;lastInteractionAt=performance.now();
    const keepHead=mode==="parked"||!!reaction?.peek;
    const touch={id:e.pointerId,start:{x:e.clientX,y:e.clientY},moved:false,peek:keepHead,at:performance.now(),held:false};
    gesture=touch;
    clearTimeout(holdTimer);
    holdTimer=setTimeout(()=>{
     if(gesture===touch&&!touch.moved){touch.held=true;react(touch.peek,false,"both");}
    },petHoldMs);
    hit.setPointerCapture(e.pointerId);
    reaction={pos:shown,peek:keepHead,until:Infinity,at:performance.now()};
    target=null;pinTarget=null;aimSamples=[];pawQueued=null;controller.pointerLeave();state("reaction");schedule();
   };
   const petMove=(e:PointerEvent)=>{
    if(!gesture||e.pointerId!==gesture.id)return;
    const point={x:e.clientX,y:e.clientY};
    if((!gesture.moved||reaction&&performance.now()-reaction.at>=2600)&&trackStroke(gesture.start,point,false)){
     clearTimeout(holdTimer);gesture.moved=true;gesture.start=point;react(gesture.peek,true);
    }
   };
   const petUp=(e:PointerEvent)=>{
    const g=gesture;
    if(!g||g.id!==e.pointerId)return;
    gesture=null;clearTimeout(holdTimer);
    lastInteractionAt=performance.now();
    if(e.type!=="pointerup"){
     if(g.peek){reaction=null;state("parked");restAt=null;schedule();}
     else if(shown){reaction=null;finishPin({x:shown.x,y:shown.y},false);schedule();}
     return;
    }
    if(!g.moved&&!g.held){
     if(trackStroke(g.start,{x:e.clientX,y:e.clientY},false))react(g.peek,true);
     else react(g.peek,false,pawForPress(0,performance.now()-g.at));
    }else if(reaction)reaction.until=Math.max(reaction.until,performance.now()+350);
   };
   const petWheel=(e:WheelEvent)=>{
    if(e.ctrlKey||!shown||gesture)return;
    const now=performance.now();
    const peek=mode==="parked"||!!reaction?.peek;
    scrollParked=false;lastInteractionAt=now;lastTap={x:shown.x,y:shown.y};
    if(!reaction){
     clearTimeout(timer);
     reaction={pos:shown,peek,until:now+1250,at:now};
     target=null;pawQueued=null;state("reaction");
    }else reaction.until=now+1250;
    const unit=e.deltaMode===1?16:e.deltaMode===2?height:1;
    controller.scroll(e.deltaX*unit,e.deltaY*unit,now);
    schedule();
   };
   const petKey=(e:KeyboardEvent)=>{
    if(e.key!=="Enter"&&e.key!==" ")return;
    e.preventDefault();clearTimeout(timer);clearTimeout(controlTap);controlTap=undefined;react(mode==="parked"||!!reaction?.peek,false);
   };
   const reset=()=>{
    gesture=null;activeTouch=null;mouseDown=null;multiTouch=null;cancelPendingDrag();clearTimeout(holdTimer);clearTimeout(timer);clearTimeout(controlTap);controlTap=undefined;
    cancelAnimationFrame(frame);frame=0;last=0;scrollAt=-Infinity;scrollStarted=-Infinity;lastInteractionAt=null;
    startPark();schedule();
   };
   const passive={passive:true};
   resize();
   window.addEventListener("resize",resize);
   window.visualViewport?.addEventListener("resize",resize);
   window.addEventListener("pointermove",onMouseMove,passive);
   window.addEventListener("pointerout",onMouseOut,passive);
   window.addEventListener("pointerdown",onMouseDown,passive);
   window.addEventListener("pointerup",onMouseUp,passive);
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
   hit.addEventListener("wheel",petWheel,passive);
   window.addEventListener("blur",reset);
   document.addEventListener("visibilitychange",reset);
   cleanup=()=>{
    cancelAnimationFrame(frame);cancelPendingDrag();clearTimeout(timer);clearTimeout(controlTap);clearTimeout(holdTimer);hit.removeAttribute("d");controller.pointerLeave();
    context.clearRect(0,0,petSprite.width,petSprite.height);placeMarker(null);
    window.removeEventListener("resize",resize);
    window.visualViewport?.removeEventListener("resize",resize);
    window.removeEventListener("pointermove",onMouseMove);
    window.removeEventListener("pointerout",onMouseOut);
    window.removeEventListener("pointerdown",onMouseDown);
    window.removeEventListener("pointerup",onMouseUp);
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
    hit.removeEventListener("wheel",petWheel);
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
  <style>{`
   .rf-cursor-pet-hit { outline: none; -webkit-tap-highlight-color: transparent; }
   .rf-cursor-pet-hit:focus-visible {
    stroke: #fff5e6;
    stroke-width: 2px;
    stroke-linecap: round;
    stroke-linejoin: round;
    filter: drop-shadow(0 0 1px #25150c) drop-shadow(0 0 2px #25150c);
   }
   @media (forced-colors: active) {
    .rf-cursor-pet-hit:focus-visible { stroke: Highlight; filter: none; }
   }
  `}</style>
  <svg style={{...layer,zIndex:91,touchAction:"none",overflow:"hidden",userSelect:"none"}}>
   <path ref={hitRef} className="rf-cursor-pet-hit" vectorEffect="non-scaling-stroke" tabIndex={0} role="button" aria-label="Interagir com o mascote" fill="transparent" style={{pointerEvents:"fill",touchAction:"none",cursor:"pointer"}}/>
  </svg>
 </>;
}
