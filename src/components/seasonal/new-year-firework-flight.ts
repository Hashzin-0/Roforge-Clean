/** A launch and its burst are chosen independently. Neither may repeat on
 * consecutive launches; the random source is injectable for deterministic tests. */
export const FIREWORK_LAUNCH_COUNT=4;
export const FIREWORK_BURST_COUNT=5;
export type FireworkChoice={launch:number;burst:number};
export function nextFireworkVariant(count:number,previous:number|undefined,random:()=>number=Math.random){
 if(!Number.isInteger(count)||count<1)throw new RangeError("Invalid variant count");
 const u=Math.min(1-Number.EPSILON,Math.max(0,random()));
 if(count===1||previous===undefined||previous<0||previous>=count)return Math.floor(u*count);
 const picked=Math.floor(u*(count-1));
 return picked>=previous?picked+1:picked;
}
export function createFireworkPicker(random:()=>number=Math.random){
 let lastLaunch:number|undefined,lastBurst:number|undefined;
 return {
  launch(){lastLaunch=nextFireworkVariant(FIREWORK_LAUNCH_COUNT,lastLaunch,random);return lastLaunch;},
  burst(){lastBurst=nextFireworkVariant(FIREWORK_BURST_COUNT,lastBurst,random);return lastBurst;},
 };
}
export type FireworkFlight={
 x:number;y:number;endX:number;endY:number;started:number;duration:number;apexWait:number;hue:number;choice:FireworkChoice;
 /** Near the top the audio still travels, but no visual rocket is drawn. */
 visibleAscent:boolean;
};
const bound=(n:number,a:number,b:number)=>Math.min(b,Math.max(a,n));
// The touch is the launch point. Limit ascent to the visible space above it,
// retaining independently randomized low, medium and high flights.
const RISE_FRACTIONS=[.10,.18,.28] as const;
export function fireworkRiseHeight(headroom:number,height:number,random:()=>number=Math.random){
 if(!Number.isFinite(headroom)||!Number.isFinite(height)||height<=0||
   headroom<Math.min(64,height*.10))return 0;
 // Reserve space for the burst itself above the rocket's apex.
 const maxRise=Math.max(0,headroom-Math.min(48,height*.065))*.62;
 const fitting=RISE_FRACTIONS.filter(f=>height*f*1.15<=maxRise);
 const candidates=fitting.length?fitting:[RISE_FRACTIONS[0]];
 const index=Math.min(candidates.length-1,Math.floor(bound(random(),0,1)*candidates.length));
 return Math.min(maxRise,height*candidates[index]*(.85+bound(random(),0,1)*.30));
}
/** In the header/hero, or at the viewport's upper edge, the burst stays
 * under the finger. Launch audio still plays on the same cue clock. */
export function makeFireworkFlight(x:number,y:number,w:number,h:number,now:number,choice:FireworkChoice,
 random:()=>number=Math.random,topRegion=false):FireworkFlight{
 const px=bound(x,0,w),py=bound(y,0,h),rise=topRegion?0:fireworkRiseHeight(py,h,random);
 const visibleAscent=rise>0;
 const drift=visibleAscent?(random()-.5)*Math.min(rise*.35,w*.12):0;
 const speed=Math.min(2,Math.max(0,Math.floor(random()*3)));
 const [min,max]=[[.64,.75],[.82,.93],[1.02,1.13]][speed];
 const duration=min+random()*(max-min),apexWait=.12+random()*.10;
 return {x:px,y:py,endX:bound(px+drift,0,w),endY:py-rise,visibleAscent,
  started:now,duration,apexWait,hue:[43,190,268,16][Math.min(3,Math.floor(random()*4))]??43,choice};
}
/** Shared cue clock: the visual and all explosion sounds/lights begin on the
 * same frame after a real silent pause at the end of the ascent. */
export function fireworkFlightPhase(f:FireworkFlight,now:number){
 const elapsed=now-f.started,travel=f.duration*1000,burstAt=travel+f.apexWait*1000;
 return {ascent:bound(elapsed/travel,0,1),burst:(elapsed-burstAt)/2100,waiting:elapsed>=travel&&elapsed<burstAt};
}
export function fireworkFlightPoint(f:FireworkFlight,t:number){
 const u=bound(t,0,1),s=1-u,dx=f.endX-f.x,dy=f.endY-f.y;
 // A cubic rocket arc, fast out of the hand and curving toward the burst.
 return {x:s*s*s*f.x+3*s*s*u*(f.x+dx*.05)+3*s*u*u*(f.endX-dx*.20)+u*u*u*f.endX,
  y:s*s*s*f.y+3*s*s*u*(f.y+dy*.36)+3*s*u*u*(f.endY-dy*.22)+u*u*u*f.endY};
}
