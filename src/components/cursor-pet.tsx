"use client";

import {useEffect, useRef} from "react";
import {readVisualPreferences, type CursorPet} from "@/lib/visual-preferences";
import {drawPetTarget, silhouettePath, targetForPet, trackStroke, petTouchIntent, type PetTouchIntent, type Point} from "@/lib/cat-cursor/interactions";
import {isControlTouch,mobilePetInterval,petBitmapBudget,controlTapDelayMs,petMarkerSize,petSprite,petSpritePosition,movingPetPoseInterval,trackPetScroll,scrollContinuityMs,idleSceneReturnMs} from "@/lib/cat-cursor/render-budget";
import {advancePet,advancePetChase,notePetTrail,petTrailPoint,smoothPetYaw,stoppedPetChase,pawForPress,petChaseReach,petHoldMs,type PawSide} from "@/lib/cat-cursor/travel";
import type {CatFrame} from "@/lib/cat-cursor/runtime";
import {playOriginalPetCall,preparePetCall} from "@/lib/cat-cursor/voices";
import {createPetRest} from "@/lib/cat-cursor/rest";

type Mode = "parked" | "following" | "returning" | "reaction" | "pinned" | "waking";
const clamp=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,v));
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;

/** The drawing is decorative; only the current, painted silhouette accepts gestures. */
export function CursorPetEffect({pet}:{pet:Exclude<CursorPet,"off">}) {
 const canvasRef=useRef<HTMLCanvasElement>(null);
 const markerRef=useRef<HTMLCanvasElement>(null);
 const hitRef=useRef<SVGPathElement>(null);

 useEffect(()=>{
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
   const dragTrail:Point[]=[];
   let chasing=stoppedPetChase;
   let shown:CatFrame|null=null;
   let parkAnchor:Point|null=null;
   let showAim=false;
   let settleRequested=false,motionSettled=false;
   let pawQueued:PawSide|null=null;
   let aimSamples:{point:Point;time:number}[]=[];
   let mouseDown:{button:number;at:number;point:Point;held:boolean;moved:boolean;control:boolean}|null=null;
   let multiTouch:{count:number;point:Point;origins:Map<number,Point>;dragged:boolean;control:boolean}|null=null;
   let holdTimer:ReturnType<typeof setTimeout>|undefined;
   let activeTouch:{id:number;start:Point;intent:PetTouchIntent;control:boolean;held:boolean;at:number}|null=null;
   let pinned:Point|null=null;
   let scrollParked=false;
   let scrollAt=-Infinity,scrollStarted=-Infinity,lastInteractionAt:number|null=null;
   const rest=createPetRest();
   let waking:{at:Point;resume:Mode;priority:number;action:()=>void}|null=null;
   let settleOnWake=false;
   let lastHitPath="";
   let ratio=0,paintMs=0,posePaintedAt=0,frameMs=1000/60;
   let paintedClip:CatFrame["state"];
   let touchMode=window.matchMedia("(pointer: coarse)").matches;
   let markerPosition:Point|null=null;
   let gesture:{id:number;start:Point;moved:boolean;peek:boolean;held:boolean}|null=null;
   let reaction:{pos:CatFrame;peek:boolean;until:number;at:number}|null=null;
   let timer:ReturnType<typeof setTimeout>|undefined;
   let controlTap:ReturnType<typeof setTimeout>|undefined;
   let sleepFrame:ReturnType<typeof setTimeout>|undefined;
   let audio:AudioContext|undefined;
   const kind=targetForPet(pet);
   const controller=CatController.create({x:0,y:0,scale:.65,reducedMotion:false,managedRest:true});
   const schedule=()=>{
    clearTimeout(sleepFrame);sleepFrame=undefined;
    if(!frame&&(controlTap===undefined||waking)&&!document.hidden)frame=requestAnimationFrame(draw);
   };
   const state=(next:Mode)=>{
    if(mode===next)return;
    if(next!=="parked"&&next!=="pinned")rest.pause();
    chasing=stoppedPetChase;mode=next;canvas.dataset.cursorPetState=next;
   };
   canvas.dataset.cursorPetState=mode;
   const resize=()=>{
    width=window.visualViewport?.width??window.innerWidth;
    const nextHeight=window.visualViewport?.height??window.innerHeight;
    if(parkAnchor)parkAnchor={...parkAnchor,y:parkAnchor.y+nextHeight-height};
    height=nextHeight;
    const budget=petBitmapBudget(window.devicePixelRatio,touchMode);
    if(ratio!==budget.ratio){
     ratio=budget.ratio;posePaintedAt=0;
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
   function finishPin(point:Point){
    pinned={x:point.x,y:point.y};target=null;dragTrail.length=0;aimSamples=[];settleRequested=false;showAim=false;
    placeMarker(null);state("pinned");enterRest(point);deferIdlePark();
   }
   function afterWake(action:()=>void,priority:number){
    if(waking){
     if(priority>=waking.priority){waking.action=action;waking.priority=priority;}
     return true;
    }
    if(!shown||!controller.beginRestWake())return false;
    waking={at:{x:shown.x,y:shown.y},resume:mode,priority,action};
    settleOnWake=false;
    clearTimeout(timer);aimSamples=[];target=null;pawQueued=null;showAim=false;placeMarker(null);
    delete canvas.dataset.cursorPetRest;
    state("waking");last=0;schedule();
    return true;
   }
   const peeking=()=>mode==="parked"||waking?.resume==="parked"||!!reaction?.peek;
   function enterRest(point:Point){
    const clip=rest.start();
    if(clip){
     controller.settleBody(point.x,point.y);
     controller.setRestClip(clip);
     canvas.dataset.cursorPetRest="settling";
    }
   }
   function draw(time:number){
    frame=0;
    if(document.hidden){last=0;return;}
    const moving=mode==="following"||mode==="returning";
    const since=last?time-last:0;
    if(moving&&since>=4&&since<23)frameMs=lerp(frameMs,since,.18);
    if(touchMode&&!moving&&last&&since<mobilePetInterval(paintMs)-2){schedule();return;}
    const drawStart=performance.now();
    if(aimSamples.length){
     for(const sample of aimSamples)controller.pointerMove(sample.point.x,sample.point.y,sample.time);
     aimSamples=[];
    }
    const resting=mode==="parked"||mode==="pinned";
    const asleep=resting&&rest.phase==="sleep";
    const dt=last?Math.min((time-last)/1000,mode==="waking"?.25:asleep?.15:.084):1/60;last=time;
    if(resting&&rest.phase===null)enterRest(pinned??shown??parkPoint(controller.update(1/60,time)));
    // The rig integrates at most 50 ms at once. Keep its pose clock alive
    // even when the canvas budget renders slowly; paint once per visible frame.
    const ticks=Math.max(1,Math.ceil(dt/.05));
    let live=controller.update(dt/ticks,time-dt*1000*(ticks-1)/ticks);
    for(let i=1;i<ticks;i++)live=controller.update(dt/ticks,time-dt*1000*(ticks-i-1)/ticks);
    if(resting){
     const next=rest.advance(dt*1000,live.state);
     if(next)controller.setRestClip(next);
     const label=live.state==="sleep"?"sleeping":live.state==="loading"?"loading":live.state==="sit"?"sitting":live.state==="idle"?"idle":"settling";
     if(canvas.dataset.cursorPetRest!==label)canvas.dataset.cursorPetRest=label;
    }
    let model=live;
    const originPoint=shown??parkPoint(live);
    if(mode==="waking"&&waking){
     model={...live,...waking.at};
     if(waking.resume==="parked")model=parkFacing(model);
    }else if(mode==="returning"){
     const end=parkPoint(live),step=advancePet(originPoint,end,dt);
     model={...live,...step.point};
     model=parkFacing(model,1-clamp(Math.hypot(end.x-model.x,end.y-model.y)/56,0,1));
     if(step.arrived){
      state("parked");enterRest(step.point);
      live=controller.update(.008,time);
      model=parkFacing({...live,...step.point});
     }
    }else if(mode==="parked"){
     model=parkFacing({...live,...parkPoint(live)});
    }else if(mode==="following"&&target){
     const special=live.state==="spinFall"||live.state==="purr360";
     const travelingDrag=dragTrail.length>1;
     const aim=travelingDrag?petTrailPoint(dragTrail,target):target;
     const goal={x:clamp(aim.x,0,width),y:clamp(aim.y,0,height)};
     const step=special?{point:originPoint,arrived:false,motion:stoppedPetChase}:advancePetChase(originPoint,goal,dt,travelingDrag?0:petChaseReach,chasing);
     chasing=step.motion;
     model={...live,x:step.point.x,y:step.point.y};
     if(!special&&shown&&chasing.speed>0){
      model={...model,pose:{...live.pose,root:{...live.pose.root,yaw:smoothPetYaw(shown.pose.root.yaw,live.pose.root.yaw,dt)}}};
     }
     if(step.arrived&&pawQueued){
      // The chase ends at the rendered position. The swat is its own
      // anchored clip, so the legacy gait cannot walk in place afterwards.
      const paw=pawQueued,point=target;
      pawQueued=null;target=null;showAim=false;settleRequested=false;aimSamples=[];
      controller.settleBody(model.x,model.y);
      controller.press(paw,point.x,point.y,time);controller.pointerLeave();
      live=controller.update(.008,time);model={...live,...step.point};
      canvas.dataset.cursorPetPaw=paw;
      reaction={pos:model,peek:false,at:time,until:time+950};
      state("reaction");
     }else if(step.arrived){
      if(settleRequested){
       finishPin(step.point);
       live=controller.update(.008,time);model={...live,...step.point};
      }else if(!motionSettled){
       motionSettled=true;
       controller.settleBody(model.x,model.y);
       live=controller.update(.008,time);model={...live,...step.point};
      }
     }
    }else if(mode==="pinned"&&pinned){
     model={...live,...pinned};
    }else if(mode==="reaction"&&reaction){
     model={...live,x:reaction.pos.x,y:reaction.pos.y};
     if(reaction.peek)model=parkFacing(model);
     const pawActive=live.state==="pawLeft"||live.state==="pawRight"||live.state==="pawBoth";
     if(!gesture&&time>=reaction.until&&(!pawActive||time-reaction.at>=2000)){
      if(reaction.peek){reaction=null;state("parked");controller.pointerLeave();}
      else{reaction=null;finishPin(model);}
     }
    }
    controller.setBodyPosition(model.x,model.y);
    if(live.state)canvas.dataset.cursorPetClip=live.state;
    shown=model;
    const origin=petSpritePosition(model.x,model.y);
    canvas.style.transform="translate3d("+origin.x+"px,"+origin.y+"px,0)";
    placeMarker(mode==="following"&&showAim?target:null);
    // Advance the bitmap and hit target on the display clock even when the
    // vector paint steps down on a device that needs more time per frame.
    const paint=!touchMode||!moving||!posePaintedAt||paintedClip!==live.state||
      time-posePaintedAt>=movingPetPoseInterval(paintMs,frameMs)-2;
    if(paint){
     context.clearRect(0,0,petSprite.width,petSprite.height);
     CatRig.draw(context,model.pose,{
      x:petSprite.anchorX,y:petSprite.anchorY,scale:model.scale,coat:pet,
      view:[0,0,petSprite.width,petSprite.height],
      // Preserve the full pose; the viewport itself hides the body at the edge.
      shadow:true,
      onSilhouette(rings){
       const path=silhouettePath(rings);
       if(path!==lastHitPath){hit.setAttribute("d",path);lastHitPath=path;}
      }
     });
     posePaintedAt=time;paintedClip=live.state;
     if(touchMode)paintMs=lerp(paintMs,performance.now()-drawStart,.22);
    }
    hit.setAttribute("transform",`translate(${model.x} ${model.y}) scale(${model.scale})`);
    if(waking&&paint&&live.wakeComplete){
     // Release only after the final native wake pose was actually drawn.
     const pending=waking;
     waking=null;controller.finishRestWake();state(pending.resume);
     pending.action();settleOnWake=false;
    }
    if((mode==="parked"||mode==="pinned")&&rest.phase==="sleep"&&live.state==="sleep"){
     // No 60 Hz loop while asleep, but still draw the breathing/sleep clip.
     sleepFrame=setTimeout(()=>{sleepFrame=undefined;schedule();},100);
    }else schedule();
   }
   function startPark(at=performance.now()){
    clearTimeout(timer);
    if(mode!=="parked"&&mode!=="returning"&&afterWake(()=>startPark(),0))return;
    target=null;reaction=null;pinned=null;aimSamples=[];pawQueued=null;showAim=false;placeMarker(null);
    if(mode==="parked"||mode==="returning")return;
    delete canvas.dataset.cursorPetRest;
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
   function follow(x:number,y:number,dragging=false,restDelay?:number,paw?:PawSide,inputAt=performance.now()){
    if(gesture)return;
    if(afterWake(()=>{
     follow(x,y,dragging&&!settleOnWake,restDelay,paw,inputAt);
     if(settleOnWake)settleChase();
    },paw?2:dragging?2:1)){
     lastInteractionAt=inputAt;
     if(dragging)settleOnWake=false;
     return;
    }
    clearTimeout(timer);
    const time=performance.now(),previous=mode;
    scrollParked=false;scrollStarted=-Infinity;scrollAt=-Infinity;lastInteractionAt=inputAt;
    if(previous!=="following"){
     if(previous==="parked"||previous==="pinned"){
      // The sleeping case was held above; awake resting poses stand directly.
      controller.trigger("idle");
     }
     pawQueued=null;
    }
    reaction=null;pinned=null;rest.wake();
    delete canvas.dataset.cursorPetRest;settleRequested=false;motionSettled=false;
    target={x,y};
    if(dragging)notePetTrail(dragTrail,target);
    else dragTrail.length=0;
    showAim=dragging;state("following");placeMarker(showAim?target:null);
    if(paw)pawQueued=paw;
    if(restDelay!==undefined)deferChaseRest(restDelay);
    queueAim(target,time);schedule();
   }
   const settleChase=()=>{
    if(waking){settleOnWake=true;return;}
    if(mode!=="following")return;
    settleRequested=true;showAim=false;placeMarker(null);schedule();
   };
   const deferChaseRest=(ms:number)=>{clearTimeout(timer);timer=setTimeout(settleChase,ms);};
   const onMouseMove=(e:PointerEvent)=>{
    if(e.pointerType==="touch"||activeTouch!==null||gesture||e.composedPath().includes(hit))return;
    if(mouseDown&&!mouseDown.moved&&trackStroke(mouseDown.point,{x:e.clientX,y:e.clientY},false)){
     clearTimeout(holdTimer);mouseDown.moved=true;
    }
    const samples=e.getCoalescedEvents?.()??[];
    if(samples.length>1&&mode==="following")for(const sample of samples.slice(-10,-1)){
     queueAim({x:sample.clientX,y:sample.clientY},sample.timeStamp);
    }
    follow(e.clientX,e.clientY,!!mouseDown?.moved&&!mouseDown.control,450);
   };
   const onMouseDown=(e:PointerEvent)=>{
    if(e.pointerType==="touch"||e.button>2||e.composedPath().includes(hit))return;
    const control=isControlTouch(e.composedPath(),(node,selector)=>node instanceof Element&&node.matches(selector));
    const press={button:e.button,point:{x:e.clientX,y:e.clientY},at:performance.now(),held:false,moved:false,control};
    mouseDown=press;
    if(e.button===0&&!control){
     clearTimeout(holdTimer);
     holdTimer=setTimeout(()=>{
      if(mouseDown===press){press.held=true;acknowledgeTap(press.point,"both");}
     },petHoldMs);
    }
   };
   const onMouseUp=(e:PointerEvent)=>{
    const press=mouseDown;
    if(!press||e.pointerType==="touch"||e.button!==press.button)return;
    mouseDown=null;clearTimeout(holdTimer);showAim=false;placeMarker(null);
    if(press.held||press.moved)return;
    const point={x:e.clientX,y:e.clientY};
    if(trackStroke(press.point,point,false))return;
    const paw=pawForPress(press.button,performance.now()-press.at);
    const action=()=>acknowledgeTap(point,paw);
    if(press.control||isControlTouch(e.composedPath(),(node,selector)=>node instanceof Element&&node.matches(selector)))afterControl(action);
    else action();
   };
   const onMouseOut=(e:PointerEvent)=>{
    if(e.pointerType!=="touch"&&!e.relatedTarget&&!gesture&&waking?.priority===1){
     waking.action=()=>startPark();
     return;
    }
    if(e.pointerType!=="touch"&&!e.relatedTarget&&!gesture&&mode==="following"){
     mouseDown=null;clearTimeout(holdTimer);showAim=false;placeMarker(null);deferPark(260);
    }
   };
   const onTouchStart=(e:TouchEvent)=>{
    const path=e.composedPath();
    if(path.includes(hit)||gesture)return;
    if(e.touches.length!==1){
     clearTimeout(holdTimer);
     const session=activeTouch;
     if(!multiTouch&&session&&session.intent==="pending"&&!session.held){
      multiTouch={count:e.touches.length,point:session.start,origins:new Map(),dragged:false,control:session.control};
     }
     if(multiTouch){
      multiTouch.count=Math.max(multiTouch.count,e.touches.length);
      for(const touch of Array.from(e.touches))if(!multiTouch.origins.has(touch.identifier)){
       multiTouch.origins.set(touch.identifier,{x:touch.clientX,y:touch.clientY});
      }
     }
     activeTouch=null;showAim=false;placeMarker(null);
     if(mode==="following")deferChaseRest(150);
     return;
    }
    if(activeTouch)return;
    const control=isControlTouch(path,(node,selector)=>node instanceof Element&&node.matches(selector));
    if(controlTap!==undefined){clearTimeout(controlTap);controlTap=undefined;schedule();}
    const touch=e.changedTouches[0];
    if(touch){
     if(!touchMode){touchMode=true;resize();}
     const session={id:touch.identifier,start:{x:touch.clientX,y:touch.clientY},intent:"pending" as PetTouchIntent,control,held:false,at:performance.now()};
     activeTouch=session;dragTrail.length=0;notePetTrail(dragTrail,session.start);
     if(!control)holdTimer=setTimeout(()=>{
      if(activeTouch===session&&session.intent==="pending"){
       session.held=true;acknowledgeTap(session.start,"both");
      }
     },petHoldMs);
    }
   };
   function pinForScroll(){
    if(scrollParked||mode==="parked"||mode==="returning")return;
    if(waking){
     // Scroll can cancel pending incidental pursuit, but cannot wake a sleeper.
     if(waking.priority===1||waking.priority===2){
      waking.priority=2;
      waking.action=()=>{if(shown&&mode!=="parked")finishPin(shown);};
     }
     return;
    }
    if(mode==="pinned")return;
    if(!shown)return;
    clearTimeout(timer);clearTimeout(holdTimer);reaction=null;pawQueued=null;
    // Preserve the actual painted position rather than pursuing the scroll
    // origin or the previous tap. Repeated scrolls do not wake the pet.
    delete canvas.dataset.cursorPetRest;
    finishPin(shown);schedule();
   }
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
    const session=activeTouch,point={x:touch.clientX,y:touch.clientY},previous=session.intent;
    session.intent=petTouchIntent(previous,session.start,point,session.control);
    if(session.intent==="pending")return;
    clearTimeout(holdTimer);
    if(session.intent==="scroll"){
     if(previous!=="scroll"){
      const now=performance.now(),span=trackPetScroll(now,scrollAt,scrollStarted);
      scrollStarted=span.start;scrollAt=now;pinForScroll();
     }
     return;
    }
    if(session.intent!=="drag")return;
    // A track starting sideways belongs to the pet until finger-up. A
    // vertical change of direction isn't a new gesture. Do not cancel
    // native scrolling for vertical starts, controls, or multitouch.
    if(e.cancelable)e.preventDefault();
    follow(point.x,point.y,true,800);
   };
   const onScroll=()=>{
    if(!touchMode||gesture)return;
    if(multiTouch){multiTouch.dragged=true;return;}
    if(activeTouch&&activeTouch.intent!=="scroll")return;
    const now=performance.now();
    if(!activeTouch&&now-scrollAt>scrollContinuityMs)return;
    const span=trackPetScroll(now,scrollAt,scrollStarted);
    scrollStarted=span.start;scrollAt=now;
    if(span.exhausted&&!scrollParked){
     scrollParked=true;
     if(mode==="pinned"||mode==="following")startPark(now);
    }
   };
   const acknowledgeTap=(point:Point,paw:PawSide)=>{
    scrollParked=false;lastInteractionAt=performance.now();scrollStarted=-Infinity;scrollAt=-Infinity;
    follow(point.x,point.y,false,undefined,paw);
   };
   function afterControl(action:()=>void){
    clearTimeout(controlTap);
    if(!waking){cancelAnimationFrame(frame);frame=0;last=0;}
    controlTap=setTimeout(()=>{controlTap=undefined;action();},controlTapDelayMs);
   }
   const onTouchEnd=(e:TouchEvent)=>{
    if(multiTouch){
     if(e.type!=="touchend")multiTouch.dragged=true;
     if(!e.touches.length){
      const multi=multiTouch;multiTouch=null;
      if(!multi.dragged&&e.type==="touchend"){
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
     activeTouch=null;clearTimeout(holdTimer);
     if(session.intent==="drag"){showAim=false;placeMarker(null);settleChase();}
     if(session.intent==="pending"&&!session.held&&ended){
      const paw=pawForPress(0,performance.now()-session.at),action=()=>acknowledgeTap(point,paw);
      if(session.control)afterControl(action);else action();
     }
     break;
    }
   };
   function openVoiceAudio(){
    if(readVisualPreferences().feedbackVolume<=0)return;
    const Audio=window.AudioContext||(window as Window&{webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
    if(!Audio)return;
    return audio??=new Audio();
   }
   function primeVoice(){
    try{
     const output=openVoiceAudio();
     if(!output)return;
     // Unlock during the trusted gesture. The vocal action might itself be
     // scheduled after the native wake clip, outside browser activation.
     if(output.state!=="running")void output.resume().catch(()=>{});
     void preparePetCall(pet).catch(()=>{});
    }catch{/* Audio is optional. The animation still runs. */}
   }
   function play(){
    try{
     const output=openVoiceAudio();
     if(!output)return;
     const active=()=>!disposed&&!document.hidden&&readVisualPreferences().feedbackVolume>0;
     const sound=()=>playOriginalPetCall(output,pet,{volume:readVisualPreferences().feedbackVolume,active});
     if(output.state==="running")void sound();
     else void output.resume().then(sound).catch(()=>{});
    }catch{/* Audio is optional. The animation still runs. */}
   }
   const react=(peekOnly:boolean,stroke:boolean,inputAt=performance.now())=>{
    if(!shown)return;
    if(afterWake(()=>react(peekOnly,stroke,inputAt),3)){
     lastInteractionAt=inputAt;return;
    }
    const time=performance.now();
    reaction={pos:shown,peek:peekOnly,until:time+(stroke?2700:1130),at:time};
    lastInteractionAt=inputAt;scrollParked=false;target=null;showAim=false;aimSamples=[];pawQueued=null;pinned=null;rest.wake();delete canvas.dataset.cursorPetRest;
    state("reaction");
    controller.settleBody(shown.x,shown.y);
    if(stroke)controller.trigger("purr360");
    else{
     delete canvas.dataset.cursorPetPaw;
     controller.meow(.95);play();
    }
    schedule();
   };
   const petDown=(e:PointerEvent)=>{
    if(e.button!==0||!shown||gesture||activeTouch!==null)return;
    primeVoice();
    clearTimeout(timer);clearTimeout(controlTap);controlTap=undefined;scrollParked=false;lastInteractionAt=performance.now();
    const keepHead=peeking();
    const touch={id:e.pointerId,start:{x:e.clientX,y:e.clientY},moved:false,peek:keepHead,held:false};
    gesture=touch;
    clearTimeout(holdTimer);
    holdTimer=setTimeout(()=>{
     if(gesture===touch&&!touch.moved){touch.held=true;react(touch.peek,false);}
    },petHoldMs);
    hit.setPointerCapture(e.pointerId);
    const hold=()=>{
     if(gesture!==touch||!shown)return;
     rest.wake();
     reaction={pos:shown,peek:keepHead,until:Infinity,at:performance.now()};
     target=null;showAim=false;aimSamples=[];pawQueued=null;controller.settleBody(shown.x,shown.y);
     delete canvas.dataset.cursorPetRest;state("reaction");schedule();
    };
    if(!afterWake(hold,3))hold();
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
     if(waking){
      afterWake(()=>{if(!g.peek&&shown)finishPin(shown);},3);
      return;
     }
     if(g.peek){reaction=null;state("parked");schedule();}
     else if(shown){reaction=null;finishPin({x:shown.x,y:shown.y});schedule();}
     return;
    }
    if(!g.moved&&!g.held){
     if(trackStroke(g.start,{x:e.clientX,y:e.clientY},false))react(g.peek,true);
     else react(g.peek,false);
    }else if(reaction)reaction.until=Math.max(reaction.until,performance.now()+350);
   };
   const petWheel=(e:WheelEvent)=>{
    if(e.ctrlKey||!shown||gesture||waking||rest.phase==="sleep"||rest.phase==="lieDown")return;
    const now=performance.now();
    const peek=mode==="parked"||!!reaction?.peek;
    scrollParked=false;lastInteractionAt=now;rest.wake();
    if(!reaction){
     clearTimeout(timer);
     reaction={pos:shown,peek,until:now+1250,at:now};
     target=null;pawQueued=null;controller.settleBody(shown.x,shown.y);state("reaction");
    }else reaction.until=now+1250;
    const unit=e.deltaMode===1?16:e.deltaMode===2?height:1;
    controller.scroll(e.deltaX*unit,e.deltaY*unit,now);
    schedule();
   };
   const petKey=(e:KeyboardEvent)=>{
    if(e.key!=="Enter"&&e.key!==" ")return;
    primeVoice();
    e.preventDefault();clearTimeout(timer);clearTimeout(controlTap);controlTap=undefined;react(peeking(),false);
   };
   const reset=()=>{
    gesture=null;activeTouch=null;mouseDown=null;multiTouch=null;clearTimeout(sleepFrame);clearTimeout(holdTimer);clearTimeout(timer);clearTimeout(controlTap);controlTap=undefined;
    cancelAnimationFrame(frame);frame=0;last=0;posePaintedAt=0;dragTrail.length=0;chasing=stoppedPetChase;scrollAt=-Infinity;scrollStarted=-Infinity;lastInteractionAt=null;
    if(waking)waking.action=()=>startPark();
    else startPark();
    schedule();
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
   window.addEventListener("touchmove",onTouchMove,{capture:true,passive:false});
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
    cancelAnimationFrame(frame);clearTimeout(sleepFrame);clearTimeout(timer);clearTimeout(controlTap);clearTimeout(holdTimer);hit.removeAttribute("d");controller.pointerLeave();
    context.clearRect(0,0,petSprite.width,petSprite.height);placeMarker(null);
    window.removeEventListener("resize",resize);
    window.visualViewport?.removeEventListener("resize",resize);
    window.removeEventListener("pointermove",onMouseMove);
    window.removeEventListener("pointerout",onMouseOut);
    window.removeEventListener("pointerdown",onMouseDown);
    window.removeEventListener("pointerup",onMouseUp);
    window.removeEventListener("touchstart",onTouchStart);
    window.removeEventListener("touchmove",onTouchMove,true);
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
    canvas.width=canvas.height=1;targetCanvas.width=targetCanvas.height=1;
   };
  }).catch(()=>{/* The effect must never interrupt navigation. */});
  return()=>{disposed=true;cleanup?.();};
 },[pet]);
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
