"use client";

import {Component,useEffect,useRef,useState,type ReactNode} from "react";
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

type RevealProps={src?:string;ready?:boolean;profile?:boolean};
export function ImageLoadingReveal(props:RevealProps){
 const enabled=useVisualFeature("imageShaders");
 if(!enabled)return props.ready?null:<span aria-hidden="true" className="rf-lazy-art-skeleton" data-static-reveal="true" data-profile-reveal={props.profile||undefined}/>;
 return <ShaderReveal {...props}/>;
}

function ShaderReveal({src,ready=false,profile=false}:RevealProps){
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
