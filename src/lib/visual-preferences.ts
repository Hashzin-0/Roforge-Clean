export const cursorPets=["off","black","orange","dog","pug","dachshund","hamster","rabbit"] as const;
export type CursorPet=typeof cursorPets[number];
export type VisualPreferences={motion:boolean;feedbackVolume:number;wakeWord:boolean;cursorPet:CursorPet};
export const defaultPreferences:VisualPreferences={motion:true,feedbackVolume:0.7,wakeWord:true,cursorPet:"off"};
const key="roforge.visual.preferences";
function stored():Partial<VisualPreferences>{
 if(typeof window==="undefined")return {};
 try{
  const raw:unknown=JSON.parse(localStorage.getItem(key)??"{}");
  return raw&&typeof raw==="object"&&!Array.isArray(raw)?raw as Partial<VisualPreferences>:{};
 }catch{return {};}
}
export function readStoredCursorPet():CursorPet|undefined{
 const pet=stored().cursorPet;
 return typeof pet==="string"&&cursorPets.includes(pet)?pet:undefined;
}
export function readVisualPreferences():VisualPreferences {
 const raw=stored();
 return {cursorPet:cursorPets.includes(raw.cursorPet as CursorPet)?raw.cursorPet as CursorPet:"off",wakeWord:typeof raw.wakeWord==="boolean"?raw.wakeWord:true,motion:typeof raw.motion==="boolean"?raw.motion:true,feedbackVolume:typeof raw.feedbackVolume==="number"&&Number.isFinite(raw.feedbackVolume)?Math.max(0,Math.min(1,raw.feedbackVolume)):0.7};
}
function signal(){window.dispatchEvent(new Event("roforge-visual-preferences"));}
export function saveVisualPreferences(value:VisualPreferences,options:{preserveCursor?:boolean}={}){
 const {motion,feedbackVolume,wakeWord}=value;
 const baseline={motion,feedbackVolume,wakeWord};
 const previous=options.preserveCursor?readStoredCursorPet():value.cursorPet;
 // Saving volume or wake word must not manufacture a cursor choice from old defaults.
 try{localStorage.setItem(key,JSON.stringify(previous===undefined?baseline:{...baseline,cursorPet:previous}));}catch{/* Storage unavailable. */}
 signal();
}
export function setStoredCursorPet(pet:CursorPet|undefined){
 const value=stored();
 if(pet===undefined)delete value.cursorPet;
 else if(cursorPets.includes(pet))value.cursorPet=pet;
 try{localStorage.setItem(key,JSON.stringify(value));}catch{/* Storage unavailable. */}
 signal();
}
