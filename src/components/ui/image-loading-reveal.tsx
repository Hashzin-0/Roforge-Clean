"use client";

import {Component,useCallback,useEffect,useRef,useState,type ReactNode} from "react";
import {useVisualFeature} from "@/lib/use-visual-experience";
import type {ImageGenerationHandle} from "img-fx";

const BURNT_ORANGE=["#201008","#62301b","#a95025","#29140b","#cf7440","#371a0e","#502412"];
type EffectComponent=(typeof import("img-fx"))["ImageGeneration"];

let modulePromise:Promise<EffectComponent>|undefined;
let gpuAvailable:boolean|undefined;
let visibleObserver:IntersectionObserver|undefined;
const visibility=new Map<Element,(visible:boolean)=>void>();

function watchVisibility(el:Element,callback:(visible:boolean)=>void) {
 if(typeof IntersectionObserver==="undefined"){callback(true);return ()=>{};}
 visibleObserver??=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries)visibility.get(target)?.(isIntersecting);
 });
 visibility.set(el,callback);
 visibleObserver.observe(el);
 return ()=>{
  visibility.delete(el);visibleObserver?.unobserve(el);
  if(!visibility.size){visibleObserver?.disconnect();visibleObserver=undefined;}
 };
}

function supportsEffect() {
 if(gpuAvailable!==undefined)return gpuAvailable;
 try{
  const probe=document.createElement("canvas").getContext("webgl2",{failIfMajorPerformanceCaveat:true});
  gpuAvailable=Boolean(probe);
  probe?.getExtension("WEBGL_lose_context")?.loseContext();
 }catch{gpuAvailable=false;}
 return gpuAvailable;
}

// A renderer failure must never change the parent card or prevent the real image.
class RevealBoundary extends Component<{children:ReactNode;onFailure:()=>void},{failed:boolean}> {
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 componentDidCatch(){this.props.onFailure();}
 render(){return this.state.failed?null:this.props.children;}
}

type RevealProps={src?:string;ready?:boolean;profile?:boolean;transition?:boolean;onComplete?:()=>void;slotReveal?:boolean};
function SlotStaticReveal({ready,profile,transition,onComplete}:RevealProps){
 // Lower visual modes and reduced motion commit the decoded image directly.
 // They must never leave a pending incoming layer waiting on a disabled GPU.
 useEffect(()=>{if(ready&&transition)onComplete?.();},[ready,transition,onComplete]);
 if(ready)return null;
 return <span aria-hidden="true" className="rf-lazy-art-skeleton" data-static-reveal="true"
  data-art-transition={transition||undefined} data-reveal-stage="loading" data-profile-reveal={profile||undefined}/>;
}
export function ImageLoadingReveal(props:RevealProps){
 const enabled=useVisualFeature("imageShaders");
 if(props.slotReveal)return enabled?<SlotShaderReveal {...props}/>:<SlotStaticReveal {...props}/>;
 // Legacy profile/preview behavior is deliberately untouched.
 if(!enabled)return props.ready?null:<span aria-hidden="true" className="rf-lazy-art-skeleton" data-static-reveal="true" data-profile-reveal={props.profile||undefined}/>;
 return <LegacyShaderReveal {...props}/>;
}

function SlotShaderReveal({src,ready=false,profile=false,transition=false,onComplete}:RevealProps){
 const container=useRef<HTMLSpanElement>(null);
 const handle=useRef<ImageGenerationHandle>(null);
 const [visible,setVisible]=useState<boolean|null>(null);
 const [pageVisible,setPageVisible]=useState(true);
 const [Effect,setEffect]=useState<EffectComponent>();
 const [done,setDone]=useState(false);
 const [failed,setFailed]=useState(false);
 const [armed,setArmed]=useState(false);
 const completed=useRef(false);
 const completeRef=useRef(onComplete);
 completeRef.current=onComplete;
 const finish=useCallback(()=>{
  if(completed.current)return;
  completed.current=true;setDone(true);completeRef.current?.();
 },[]);
 const allow=pageVisible&&visible===true&&!done&&!failed;
 const running=Boolean(Effect&&allow);
 // Cached replacements still run the one-shot sweep, unlike an initial
 // fast hit where the loader may never appear at all.
 const show=!ready||(transition&&!done)||(running&&armed);

 useEffect(()=>{
  const el=container.current;
  return show&&el?watchVisibility(el,setVisible):undefined;
 },[show]);

 useEffect(()=>{
  const sync=()=>setPageVisible(!document.hidden);
  document.addEventListener("visibilitychange",sync);
  sync();
  return ()=>document.removeEventListener("visibilitychange",sync);
 },[]);

 useEffect(()=>{
  if(!allow||Effect||(!transition&&ready))return;
  if(!supportsEffect()){setFailed(true);return;}
  let current=true;
  modulePromise??=import("img-fx").then(mod=>mod.ImageGeneration);
  void modulePromise.then(Loaded=>{if(current)setEffect(()=>Loaded);},()=>{if(current)setFailed(true);});
  return ()=>{current=false;};
 },[allow,ready,Effect,transition]);

 useEffect(()=>{
  if(!running||(!transition&&ready))return;
  const frame=requestAnimationFrame(()=>setArmed(true));
  return ()=>cancelAnimationFrame(frame);
 },[running,ready,transition]);

 useEffect(()=>{
  if(!ready||!running||!armed||!handle.current||!src)return;
  // One shot only; autoReveal would hide a successfully loaded image again.
  // Give the image pool its own React effect and frame before triggering.
  const frame=requestAnimationFrame(()=>handle.current?.triggerReveal({hold:"manual"}));
  const fallback=window.setTimeout(finish,3200);
  return ()=>{cancelAnimationFrame(frame);window.clearTimeout(fallback);};
 },[running,ready,armed,src,finish]);

 // Disabled/slow WebGL or a texture rejected due to remote CORS must never
 // keep the old artwork indefinitely. The underlying decoded IMG uses
 // the same visual sweep as a CSS fallback until this short deadline.
 useEffect(()=>{
  if(!ready||done)return;
  if((transition&&visible===false)||!pageVisible){finish();return;}
  if(!transition){
   if(failed&&(armed||running))finish();
   return;
  }
  if(running&&armed)return;
  const deadline=window.setTimeout(finish,failed?640:900);
  return ()=>window.clearTimeout(deadline);
 },[ready,done,transition,visible,pageVisible,failed,armed,running,finish]);

 if(!show)return null;
 return <span ref={container} aria-hidden="true" className="rf-lazy-art-skeleton"
  data-profile-reveal={profile||undefined} data-art-transition={transition||undefined}
  data-reveal-stage={ready?"revealing":"loading"} data-reveal-mode={running?"shader":"fallback"}>
  {Effect&&allow&&(!ready||armed||transition)&&<RevealBoundary onFailure={()=>setFailed(true)}>
   <Effect ref={handle} className="rf-img-fx-layer" preset="sweep-gradient"
    theme={profile?"dark":"auto"} cardBg={profile?"#241108":undefined}
    colors={profile?BURNT_ORANGE:undefined} images={src} revealInitialDelay={0}
    onCycle={event=>{if(event.phase==="visible"&&ready)finish();}}>
    <span className="rf-img-fx-size"/>
   </Effect>
  </RevealBoundary>}
 </span>;
}

// Original loading/reveal flow outside the showcase slot opt-in.
function LegacyShaderReveal({src,ready=false,profile=false}:RevealProps){
 const container=useRef<HTMLSpanElement>(null);
 const handle=useRef<ImageGenerationHandle>(null);
 const [visible,setVisible]=useState(false);
 const [enabled,setEnabled]=useState(false);
 const [Effect,setEffect]=useState<EffectComponent>();
 const [done,setDone]=useState(false);
 const allow=enabled&&visible&&!done;
 const running=Boolean(Effect&&allow);
 const [armed,setArmed]=useState(false);
 const show=!ready||(running&&armed);

 useEffect(()=>{
  const el=container.current;
  return show&&el?watchVisibility(el,setVisible):undefined;
 },[show]);

 useEffect(()=>{
  const sync=()=>setEnabled(!document.hidden);
  document.addEventListener("visibilitychange",sync);
  sync();
  return ()=>document.removeEventListener("visibilitychange",sync);
 },[]);

 useEffect(()=>{
  if(!allow||ready||Effect||!supportsEffect())return;
  let current=true;
  modulePromise??=import("img-fx").then(mod=>mod.ImageGeneration);
  void modulePromise.then(Loaded=>{if(current)setEffect(()=>Loaded);},()=>{if(current)setDone(true);});
  return ()=>{current=false;};
 },[allow,ready,Effect]);

 // A fast/cache hit never waits for a shader to load or starts a reveal late.
 useEffect(()=>{
  if(!running||ready)return;
  const frame=requestAnimationFrame(()=>setArmed(true));
  return ()=>cancelAnimationFrame(frame);
 },[running,ready]);

 useEffect(()=>{
  if(!ready||!running||!armed||!handle.current)return;
  // Use the one-shot API: autoReveal would eventually hide a loaded image again.
  handle.current.triggerReveal({hold:"manual"});
  const fallback=window.setTimeout(()=>setDone(true),3400);
  return ()=>window.clearTimeout(fallback);
 },[running,ready,armed]);

 if(!show)return null;
 return <span ref={container} aria-hidden="true" className="rf-lazy-art-skeleton" data-profile-reveal={profile||undefined}>
  {Effect&&allow&&(!ready||armed)&&<RevealBoundary onFailure={()=>setDone(true)}>
   <Effect ref={handle} className="rf-img-fx-layer" preset="sweep-gradient"
    theme={profile?"dark":"auto"} cardBg={profile?"#241108":undefined}
    colors={profile?BURNT_ORANGE:undefined} images={src} revealInitialDelay={0}
    onCycle={event=>{if(event.phase==="visible")setDone(true);}}>
    <span className="rf-img-fx-size"/>
   </Effect>
  </RevealBoundary>}
 </span>;
}
