import type {Point} from "./interactions";

export type PawSide="left"|"right"|"both";
export const petHoldMs=420;
export const petChaseReach=22;
export const petTrailGap=48;

export function trailBehind(aim:Point,previous:Point){
 const dx=aim.x-previous.x,dy=aim.y-previous.y,distance=Math.hypot(dx,dy);
 if(distance<2)return null;
 return {x:dx/distance,y:dy/distance};
}

export function trailGoal(aim:Point,direction:Point,gap=petTrailGap):Point{
 return {x:aim.x-direction.x*gap,y:aim.y-direction.y*gap};
}

/** Distance-limited locomotion in the same viewport space as the marker. */
export function advancePet(from:Point,to:Point,seconds:number,reach=0){
 const dx=to.x-from.x,dy=to.y-from.y,distance=Math.hypot(dx,dy);
 const remaining=Math.max(0,distance-reach);
 const speed=remaining>145?540:remaining>55?365:190;
 const step=Math.min(remaining,speed*Math.min(Math.max(seconds,0),.09));
 if(!distance||!step)return {point:from,arrived:remaining<=.1};
 const ratio=step/distance;
 return {point:{x:from.x+dx*ratio,y:from.y+dy*ratio},arrived:remaining-step<=.1};
}

export function pawForPress(button:number,heldMs:number):PawSide{
 return button===1||heldMs>=petHoldMs?"both":button===2?"right":"left";
}
