export const cursorPets=["off","black","orange","dog","pug","dachshund","hamster","rabbit"] as const;
export type CursorPet=typeof cursorPets[number];
export type VisualPreferences={motion:boolean;feedbackVolume:number;wakeWord:boolean;cursorPet:CursorPet};
export const defaultPreferences:VisualPreferences={motion:true,feedbackVolume:0.7,wakeWord:true,cursorPet:"off"};
const key="roforge.visual.preferences";
export function readVisualPreferences():VisualPreferences {
 if(typeof window==="undefined")return defaultPreferences;
 try{
  const raw=JSON.parse(localStorage.getItem(key)??"{}") as Partial<VisualPreferences>;
  return {cursorPet:cursorPets.includes(raw.cursorPet as CursorPet)?raw.cursorPet as CursorPet:"off",wakeWord:typeof raw.wakeWord==="boolean"?raw.wakeWord:true,motion:typeof raw.motion==="boolean"?raw.motion:true,feedbackVolume:typeof raw.feedbackVolume==="number"&&Number.isFinite(raw.feedbackVolume)?Math.max(0,Math.min(1,raw.feedbackVolume)):0.7};
 }catch{return defaultPreferences;}
}
export function saveVisualPreferences(value:VisualPreferences){
 try{localStorage.setItem(key,JSON.stringify(value));}catch{/* Storage unavailable. */}
 window.dispatchEvent(new Event("roforge-visual-preferences"));
}
