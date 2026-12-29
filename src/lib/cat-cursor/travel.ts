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

/** Samples lie on the real drag path. Walking backward along it cannot send
 * the pet toward the extrapolated opposite side of a sudden turn. */
export function notePetTrail(points:Point[],point:Point){
 const last=points.at(-1);
 if(last&&Math.hypot(point.x-last.x,point.y-last.y)<2)return;
 points.push(point);
 if(points.length>64)points.splice(0,points.length-64);
}

export function petTrailPoint(points:readonly Point[],aim:Point,gap=petTrailGap):Point{
 let from=aim,remaining=gap;
 for(let i=points.length-1;i>=0;i--){
  const to=points[i],dx=to.x-from.x,dy=to.y-from.y,len=Math.hypot(dx,dy);
  if(len>0&&remaining<=len)return {x:from.x+dx*remaining/len,y:from.y+dy*remaining/len};
  remaining-=len;from=to;
 }
 return from;
}

type ChaseMotion={speed:number;heading:Point};
export const stoppedPetChase:ChaseMotion={speed:0,heading:{x:0,y:0}};

export function advancePetChase(from:Point,to:Point,seconds:number,reach:number,motion:ChaseMotion){
 const dx=to.x-from.x,dy=to.y-from.y,distance=Math.hypot(dx,dy),remaining=Math.max(0,distance-reach);
 if(remaining<=.25)return {point:from,arrived:true,motion:stoppedPetChase};
 const dt=Math.min(.05,Math.max(0,seconds)),heading={x:dx/distance,y:dy/distance};
 if(!dt)return {point:from,arrived:false,motion};
 // Brake before taking a corner. There is no lateral velocity to carry the
 // body past the marker after a reversal; only motion along the new leg.
 const alignment=Math.max(0,Math.min(1,motion.heading.x*heading.x+motion.heading.y*heading.y));
 const start=motion.speed*alignment;
 const desired=Math.min(535,Math.sqrt(2*1650*remaining));
 const speed=start+(desired-start)*(-Math.expm1(-dt/(start>desired?.075:.105)));
 const step=Math.min(remaining,(start+speed)/2*dt);
 const arrived=remaining-step<=.25;
 return {point:{x:from.x+heading.x*step,y:from.y+heading.y*step},arrived,motion:arrived?stoppedPetChase:{speed,heading}};
}

export function smoothPetYaw(previous:number,target:number,seconds:number){
 const dt=Math.max(0,Math.min(seconds,.05));
 const delta=Math.atan2(Math.sin(target-previous),Math.cos(target-previous));
 const step=delta*(-Math.expm1(-18*dt));
 return previous+Math.max(-12*dt,Math.min(12*dt,step));
}
