"use client";
import {useCallback,useLayoutEffect,useRef} from "react";
import {useVisualFeature} from "@/lib/use-visual-experience";
import {useLazyVisualModule} from "@/lib/use-lazy-visual-module";
import type {CatalogFieldCapture} from "./catalog-field-transition";
const load=()=>import("./catalog-field-transition");

export function useCatalogFieldTransition(category:string){
 const root=useRef<HTMLElement>(null),pending=useRef<CatalogFieldCapture|null>(null);
 const runtime=useLazyVisualModule(useVisualFeature("cardFeedback"),load);
 const capture=useCallback((next:string)=>{
  if(next!==category&&root.current&&runtime)pending.current=runtime.takeCatalogFieldSnapshot(root.current,category);
 },[category,runtime]);
 useLayoutEffect(()=>{
  if(!runtime){pending.current=null;return;}
  const prior=pending.current,container=root.current;
  if(!prior||prior.from===category||!container)return;
  pending.current=null;
  return runtime.animateCatalogFieldChanges(container,prior);
 },[category,runtime]);
 return {root,capture};
}
