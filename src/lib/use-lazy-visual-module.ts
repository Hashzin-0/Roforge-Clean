"use client";

import {useEffect,useState} from "react";

const loads=new WeakMap<() => Promise<unknown>,Promise<unknown>>();
/** Import only after the persisted capability allows it. Previously loaded code can stay cached. */
export function useLazyVisualModule<T>(allowed:boolean,load:()=>Promise<T>):T|undefined{
 const [module,setModule]=useState<T>();
 useEffect(()=>{
  if(!allowed||module!==undefined)return;
  let listening=true;
  let pending=loads.get(load) as Promise<T>|undefined;
  if(!pending){
   pending=load();
   loads.set(load,pending);
   void pending.catch(()=>{if(loads.get(load)===pending)loads.delete(load);});
  }
  void pending.then(value=>{if(listening)setModule(()=>value);},()=>{/* Fallback remains interactive. */});
  return()=>{listening=false;};
 },[allowed,load,module]);
 return allowed?module:undefined;
}
