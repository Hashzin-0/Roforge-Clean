import type {Point} from "./interactions";

// Defer the decoration for control taps so the page can respond first.
const CONTROL_SELECTOR='button,a[href],input,textarea,select,summary,label,[contenteditable]:not([contenteditable="false"]),[role="button"],[role="tab"],[role="menuitem"],[role="slider"],[data-cursor-pet-ignore]';

export function isControlTouch(path:readonly EventTarget[], isControl:(entry:EventTarget,selector:string)=>boolean){
 return path.some(entry=>isControl(entry,CONTROL_SELECTOR));
}

export const petSprite={width:244,height:236,anchorX:122,anchorY:139} as const;
export const petMarkerSize=32;
export const mobilePetFrameMs=1000/30;
export const controlTapDelayMs=140;

// Reserve most of each frame interval for the interface on slower devices.
export function mobilePetInterval(recentPaintMs:number){
 return Math.min(1000/12,Math.max(mobilePetFrameMs,recentPaintMs*3));
}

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

/** Harmonic intervals avoid a 33→50ms cliff from small paint-cost changes.
 * Locomotion/coordinates still advance on every display frame.
 */
export function movingPetPoseInterval(recentPaintMs:number,frameMs=1000/60){
 const display=Math.max(7,Math.min(frameMs,20));
 const fraction=.43;
 return display*Math.max(1,Math.min(Math.floor(84/display),Math.ceil(recentPaintMs/(display*fraction))));
}
