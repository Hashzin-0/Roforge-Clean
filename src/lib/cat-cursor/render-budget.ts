import type {Point} from "./interactions";

// Decoration must never start while a touch is operating the actual page.
const CONTROL_SELECTOR='button,a[href],input,textarea,select,summary,label,[contenteditable]:not([contenteditable="false"]),[role="button"],[role="tab"],[role="menuitem"],[role="slider"],[data-cursor-pet-ignore]';

export function isControlTouch(path:readonly EventTarget[], isControl:(entry:EventTarget,selector:string)=>boolean){
 return path.some(entry=>isControl(entry,CONTROL_SELECTOR));
}

export const petSprite={width:244,height:236,anchorX:122,anchorY:139} as const;
export const petMarkerSize=32;
export const mobilePetFrameMs=1000/30;

export function petBitmapBudget(devicePixelRatio:number,touch:boolean){
 const ratio=Math.min(Math.max(1,devicePixelRatio||1),touch?1.25:2);
 return {ratio,width:Math.round(petSprite.width*ratio),height:Math.round(petSprite.height*ratio),marker:Math.round(petMarkerSize*ratio)};
}

export function petSpritePosition(x:number,y:number):Point {
 return {x:x-petSprite.anchorX,y:y-petSprite.anchorY};
}

export const scrollContinuityMs=1000;
export const longScrollReturnMs=12000;
export const idleSceneReturnMs=12000;
export function trackPetScroll(now:number,last:number,started:number){
 const start=Number.isFinite(started)&&now-last<=scrollContinuityMs?started:now;
 return {start,exhausted:now-start>=longScrollReturnMs};
}
