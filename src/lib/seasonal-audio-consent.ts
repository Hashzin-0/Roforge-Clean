"use client";

import {useSyncExternalStore} from "react";

/** Separate, revocable permission for seasonal sound effects. Neither terms
 * acceptance, analytics consent nor the site's feedback volume grants it. */
export const SEASONAL_AUDIO_KEY="roforge:seasonal-audio-consent:v1";
export const SEASONAL_AUDIO_EVENT="roforge-seasonal-audio-consent";
export type SeasonalAudioConsent="unset"|"allowed"|"denied";
let fallback:SeasonalAudioConsent|undefined;
export function parseSeasonalAudioConsent(value:unknown):SeasonalAudioConsent{
 return value==="allowed"||value==="denied"?value:"unset";
}
export function readSeasonalAudioConsent():SeasonalAudioConsent{
 if(fallback!==undefined)return fallback;
 if(typeof window==="undefined")return "unset";
 try{return parseSeasonalAudioConsent(window.localStorage.getItem(SEASONAL_AUDIO_KEY));}
 catch{return "unset";}
}
export function setSeasonalAudioConsent(choice:SeasonalAudioConsent){
 if(typeof window==="undefined")return;
 try{
  if(choice==="unset")window.localStorage.removeItem(SEASONAL_AUDIO_KEY);
  else window.localStorage.setItem(SEASONAL_AUDIO_KEY,choice);
  fallback=undefined;
 }catch{fallback=choice;}
 window.dispatchEvent(new Event(SEASONAL_AUDIO_EVENT));
}
function subscribe(listener:()=>void){
 const onStorage=(event:StorageEvent)=>{
  if(event.key===SEASONAL_AUDIO_KEY||event.key===null){fallback=undefined;listener();}
 };
 window.addEventListener(SEASONAL_AUDIO_EVENT,listener);
 window.addEventListener("storage",onStorage);
 return ()=>{
  window.removeEventListener(SEASONAL_AUDIO_EVENT,listener);
  window.removeEventListener("storage",onStorage);
 };
}
export function useSeasonalAudioConsent(){
 return useSyncExternalStore(subscribe,readSeasonalAudioConsent,()=> "unset" as const);
}

/** Calendar key must come from the synchronized local seasonal clock. */
export function isNewYearAudioPromptDate(dateKey:string){
 return /^\d{4}-(12-31|01-01)$/.test(dateKey);
}
