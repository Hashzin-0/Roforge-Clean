import {useLayoutEffect,useRef,type PointerEvent as ReactPointerEvent} from "react";
import {useLazyVisualModule} from "@/lib/use-lazy-visual-module";
import {useVisualExperience} from "@/lib/use-visual-experience";
import type {attachCardTilt} from "./card-tilt-effect";

const loadTilt=()=>import("./card-tilt-effect").then(mod=>mod.attachCardTilt);
export function useCardTilt(limit=7){
 const ref=useRef<HTMLElement>(null);
 const current=useRef<ReturnType<typeof attachCardTilt>|null>(null);
 const {gates,preferences}=useVisualExperience();
 const attach=useLazyVisualModule(gates.cardDepth,loadTilt);
 const strength=preferences.mode==="balanced"?limit*.64:limit;
 useLayoutEffect(()=>{
  const element=ref.current;
  if(!element||!attach)return;
  const runtime=attach(element,strength);current.current=runtime;
  return()=>{current.current=null;runtime.dispose();};
 },[attach,strength]);
 function move(event:ReactPointerEvent<HTMLElement>){if(gates.cardDepth)current.current?.move(event);}
 function leave(){if(gates.cardDepth)current.current?.leave();}
 return {ref,move,leave};
}
