"use client";
import {useSyncExternalStore} from "react";
import {createUtcClock,type UtcClock} from "./utc-clock";
import {
 defaultSeasonalPreferences,dismissAutomaticSeason,nextLocalMidnight,parseSeasonalPreferences,
 resolveSeasonalTheme,seasonalOccurrence,SEASONAL_STORAGE_KEY,
 type SeasonalPreferences,type SeasonalSelection,type SeasonalState,
} from "./seasonal-theme";

const serverState=resolveSeasonalTheme(defaultSeasonalPreferences,new Date(2000,5,1));
const NEW_YEAR_FINISHED_KEY="roforge:new-year-finished:v1";
let finishedMemory:number|undefined;
function finishedYear(){
 try{const value=Number(window.localStorage.getItem(NEW_YEAR_FINISHED_KEY));return value||finishedMemory;}
 catch{return finishedMemory;}
}
let memory:SeasonalPreferences|undefined;
let cached:SeasonalState=serverState,cachedKey="";
const listeners=new Set<()=>void>();
let timer:ReturnType<typeof setTimeout>|undefined,refreshTimer:ReturnType<typeof setInterval>|undefined;
let clock:UtcClock|undefined,clockReady=false;
export const seasonalEpochNow=()=>clock?.now()??Date.now();
const seasonalNow=()=>new Date(seasonalEpochNow());
function readPreferences():SeasonalPreferences{
 if(memory)return memory;
 try{return parseSeasonalPreferences(window.localStorage.getItem(SEASONAL_STORAGE_KEY));}
 catch{return defaultSeasonalPreferences;}
}
export function readSeasonalState():SeasonalState{
 if(typeof window==="undefined")return serverState;
 const preferences=readPreferences(),now=seasonalNow();
 // Do not auto-enable a holiday from an unverified device date while the
 // first UTC probe is pending. Manual selections remain immediate.
 let resolved:SeasonalState=!clockReady&&preferences.selection==="auto"&&preferences.automatic?
  {preferences,active:null,source:null,occurrence:null}:resolveSeasonalTheme(preferences,now);
 const year=resolved.occurrence??now.getFullYear();
 if(resolved.active==="newYear"&&resolved.source==="automatic"&&finishedYear()===year)
  resolved={preferences,active:null,source:null,occurrence:null};
 const key=JSON.stringify(resolved);
 if(key!==cachedKey){cachedKey=key;cached=resolved;}
 return cached;
}
function notify(){listeners.forEach(listener=>listener());}
function save(preferences:SeasonalPreferences){
 try{window.localStorage.setItem(SEASONAL_STORAGE_KEY,JSON.stringify(preferences));memory=undefined;}
 catch{memory=preferences;}
 notify();
 if(clock)syncClock();
}
function scheduleMidnight(){
 if(timer)clearTimeout(timer);
 const now=seasonalNow();
 timer=setTimeout(()=>{notify();scheduleMidnight();},Math.max(1000,nextLocalMidnight(now)-now.getTime()+30));
}
function syncClock(){
 const current=clock,preferences=readPreferences();
 if(!current||document.hidden||(!preferences.automatic&&preferences.selection!=="newYear")||
  (preferences.selection!=="auto"&&preferences.selection!=="newYear"))return;
 void current.sync().catch(()=>false).then(()=>{
  if(clock!==current)return;
  clockReady=true;notify();scheduleMidnight();
 });
}
function onRefresh(){notify();scheduleMidnight();syncClock();}
function onStorage(event:StorageEvent){
 if(event.key===SEASONAL_STORAGE_KEY||event.key===NEW_YEAR_FINISHED_KEY||event.key===null){memory=undefined;finishedMemory=undefined;onRefresh();}
}
function subscribe(listener:()=>void){
 listeners.add(listener);
 if(listeners.size===1){
  window.addEventListener("storage",onStorage);
  window.addEventListener("pageshow",onRefresh);
  window.addEventListener("focus",onRefresh);
  document.addEventListener("visibilitychange",onRefresh);
  clock=createUtcClock({samples:1});clockReady=false;
  scheduleMidnight();syncClock();
  refreshTimer=setInterval(syncClock,900000);
 }
 return ()=>{
  listeners.delete(listener);
  if(!listeners.size){
   window.removeEventListener("storage",onStorage);window.removeEventListener("pageshow",onRefresh);
   window.removeEventListener("focus",onRefresh);document.removeEventListener("visibilitychange",onRefresh);
   if(timer)clearTimeout(timer);timer=undefined;
   if(refreshTimer)clearInterval(refreshTimer);refreshTimer=undefined;
   clock?.dispose();clock=undefined;clockReady=false;
  }
 };
}
export function useSeasonalTheme(){
 return useSyncExternalStore(subscribe,readSeasonalState,()=>serverState);
}
export function setSeasonalAutomatic(automatic:boolean){
 const preferences=readPreferences();
 // Re-enabling is an explicit request to let today's event activate again.
 const current=seasonalOccurrence(seasonalNow()),dismissed={...preferences.dismissed};
 if(automatic&&current)delete dismissed[current.theme];
 save({...preferences,automatic,dismissed});
}
export function setSeasonalSelection(selection:SeasonalSelection){
 const preferences=readPreferences(),dismissed={...preferences.dismissed};
 if(selection==="newYear"){
  finishedMemory=undefined;try{window.localStorage.removeItem(NEW_YEAR_FINISHED_KEY);}catch{/* memory only */}
 }
 const current=seasonalOccurrence(seasonalNow());
 if(selection==="auto"&&current)delete dismissed[current.theme];
 save({...preferences,selection,dismissed});
}
/** Finish this occurrence, not the user's future automatic preference. */
export function finishNewYearSeason(year:number){
 if(!Number.isInteger(year))return;
 finishedMemory=year;try{window.localStorage.setItem(NEW_YEAR_FINISHED_KEY,String(year));}catch{/* memory only */}
 notify();
}
export function dismissSeasonalTheme(){
 const state=readSeasonalState();
 if(state.source==="automatic")save(dismissAutomaticSeason(state));
}

/** A stable local date snapshot, using the same UTC-synchronized clock as the
 * seasonal calendar. Subscribers are notified at local midnight. */
function localDateKey(){
 if(typeof window==="undefined"||!clockReady)return "";
 const d=seasonalNow();
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
}
export function useSeasonalDateKey(){
 return useSyncExternalStore(subscribe,localDateKey,()=>"");
}
