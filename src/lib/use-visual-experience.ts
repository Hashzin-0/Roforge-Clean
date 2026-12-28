"use client";

import {useSyncExternalStore} from "react";
import {readStoredCursorPet,readVisualPreferences} from "./visual-preferences";
import {
 VISUAL_EXPERIENCE_KEY,VISUAL_EXPERIENCE_EVENT,defaultVisualExperience,deferredVisualPolicy,
 parseVisualExperience,resolveVisualExperience,withVisualMode,type VisualExperience,type VisualFeature,type VisualMode,
} from "./visual-experience";

type Policy=ReturnType<typeof resolveVisualExperience>;
const mediaQuery="(prefers-reduced-motion: reduce)";
let memory:VisualExperience|undefined;
let last={signature:"",policy:deferredVisualPolicy},dirty=true;
const listeners=new Set<()=>void>();
let media:MediaQueryList|undefined;
export function readExperiencePolicy():Policy{
 if(typeof window==="undefined")return deferredVisualPolicy;
 if(!dirty&&listeners.size)return last.policy;
 let value=memory??defaultVisualExperience,legacyOverridesPreset=!memory;
 if(!memory){try{
  value=parseVisualExperience(localStorage.getItem(VISUAL_EXPERIENCE_KEY));
  legacyOverridesPreset=value===defaultVisualExperience;
 }catch{/* defer to defaults */}}
 const {motion}=readVisualPreferences(),cursorPet=readStoredCursorPet();
 const reduced=media?.matches??matchMedia(mediaQuery).matches;
 const signature=JSON.stringify([value,motion,cursorPet,reduced,legacyOverridesPreset]);
 if(signature!==last.signature)last={signature,policy:resolveVisualExperience(value,{motion,cursorPet,reducedMotion:reduced,legacyOverridesPreset})};
 dirty=false;return last.policy;
}
const update=()=>{dirty=true;listeners.forEach(callback=>callback());};
function subscribe(callback:()=>void){
 listeners.add(callback);
 if(listeners.size===1){
  dirty=true;
  media=matchMedia(mediaQuery);media.addEventListener("change",update);
  window.addEventListener("storage",update);window.addEventListener("roforge-visual-preferences",update);
  window.addEventListener(VISUAL_EXPERIENCE_EVENT,update);
 }
 return ()=>{
  listeners.delete(callback);
  if(listeners.size)return;
  media?.removeEventListener("change",update);media=undefined;
  window.removeEventListener("storage",update);window.removeEventListener("roforge-visual-preferences",update);
  window.removeEventListener(VISUAL_EXPERIENCE_EVENT,update);
 };
}
export function useVisualExperience(){return useSyncExternalStore(subscribe,readExperiencePolicy,()=>deferredVisualPolicy);}
export function useVisualFeature(flag:VisualFeature){return useVisualExperience().gates[flag];}
export function saveVisualExperience(value:VisualExperience){
 const old=readExperiencePolicy();
 const hadExplicitOff=old.cursorUsesLegacy&&readStoredCursorPet()==="off"&&value.overrides.cursor===undefined;
 const clean=parseVisualExperience(hadExplicitOff?{...value,overrides:{...value.overrides,cursor:false}}:value);
 try{localStorage.setItem(VISUAL_EXPERIENCE_KEY,JSON.stringify(clean));memory=undefined;}
 catch{memory=clean;}
 window.dispatchEvent(new Event(VISUAL_EXPERIENCE_EVENT));
}
export function setVisualMode(mode:VisualMode){
 const {preferences}=readExperiencePolicy();
 const next=withVisualMode(preferences,mode);
 if(next!==preferences)saveVisualExperience(next);
}
export function setVisualOverride(feature:VisualFeature,enabled:boolean|undefined){
 const {preferences}=readExperiencePolicy(),overrides={...preferences.overrides};
 if(enabled===undefined)delete overrides[feature];else overrides[feature]=enabled;
 saveVisualExperience({...preferences,overrides});
}
