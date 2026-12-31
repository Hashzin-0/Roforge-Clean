"use client";
import {useSyncExternalStore} from "react";
import {
 defaultSeasonalPreferences,dismissAutomaticSeason,nextLocalMidnight,parseSeasonalPreferences,
 resolveSeasonalTheme,seasonalOccurrence,SEASONAL_STORAGE_KEY,
 type SeasonalPreferences,type SeasonalSelection,type SeasonalState,
} from "./seasonal-theme";

const serverState=resolveSeasonalTheme(defaultSeasonalPreferences,new Date(2000,5,1));
let memory:SeasonalPreferences|undefined;
let cached:SeasonalState=serverState,cachedKey="";
const listeners=new Set<()=>void>();
let timer:ReturnType<typeof setTimeout>|undefined;
function readPreferences():SeasonalPreferences{
 if(memory)return memory;
 try{return parseSeasonalPreferences(window.localStorage.getItem(SEASONAL_STORAGE_KEY));}
 catch{return defaultSeasonalPreferences;}
}
export function readSeasonalState():SeasonalState{
 if(typeof window==="undefined")return serverState;
 const preferences=readPreferences(),now=new Date(),resolved=resolveSeasonalTheme(preferences,now);
 const key=JSON.stringify(resolved);
 if(key!==cachedKey){cachedKey=key;cached=resolved;}
 return cached;
}
function notify(){listeners.forEach(listener=>listener());}
function save(preferences:SeasonalPreferences){
 try{window.localStorage.setItem(SEASONAL_STORAGE_KEY,JSON.stringify(preferences));memory=undefined;}
 catch{memory=preferences;}
 notify();
}
function scheduleMidnight(){
 if(timer)clearTimeout(timer);
 const now=new Date();
 timer=setTimeout(()=>{notify();scheduleMidnight();},Math.max(1000,nextLocalMidnight(now)-now.getTime()+30));
}
function onRefresh(){notify();scheduleMidnight();}
function onStorage(event:StorageEvent){
 if(event.key===SEASONAL_STORAGE_KEY||event.key===null){memory=undefined;onRefresh();}
}
function subscribe(listener:()=>void){
 listeners.add(listener);
 if(listeners.size===1){
  window.addEventListener("storage",onStorage);
  window.addEventListener("pageshow",onRefresh);
  window.addEventListener("focus",onRefresh);
  document.addEventListener("visibilitychange",onRefresh);
  scheduleMidnight();
 }
 return ()=>{
  listeners.delete(listener);
  if(!listeners.size){
   window.removeEventListener("storage",onStorage);window.removeEventListener("pageshow",onRefresh);
   window.removeEventListener("focus",onRefresh);document.removeEventListener("visibilitychange",onRefresh);
   if(timer)clearTimeout(timer);timer=undefined;
  }
 };
}
export function useSeasonalTheme(){
 return useSyncExternalStore(subscribe,readSeasonalState,()=>serverState);
}
export function setSeasonalAutomatic(automatic:boolean){
 const preferences=readPreferences();
 // Re-enabling is an explicit request to let today's event activate again.
 const current=seasonalOccurrence(new Date()),dismissed={...preferences.dismissed};
 if(automatic&&current)delete dismissed[current.theme];
 save({...preferences,automatic,dismissed});
}
export function setSeasonalSelection(selection:SeasonalSelection){
 const preferences=readPreferences(),dismissed={...preferences.dismissed};
 const current=seasonalOccurrence(new Date());
 if(selection==="auto"&&current)delete dismissed[current.theme];
 save({...preferences,selection,dismissed});
}
export function dismissSeasonalTheme(){
 const state=readSeasonalState();
 if(state.source==="automatic")save(dismissAutomaticSeason(state));
}
