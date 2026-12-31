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
 x:number;y:number;endX:number;endY:number;started:number;duration:number;hue:number;choice:FireworkChoice;
};
const bound=(n:number,a:number,b:number)=>Math.min(b,Math.max(a,n));
/** Launch at the pointer. At the very top, launch from just below the
 * pointer instead, so there is still room for a visible ascent. */
export function makeFireworkFlight(x:number,y:number,w:number,h:number,now:number,choice:FireworkChoice,random:()=>number=Math.random):FireworkFlight{
 const margin=Math.min(14,w/2,h/2);
 const px=bound(x,margin,Math.max(margin,w-margin)),py=bound(y,margin,Math.max(margin,h-margin));
 const rise=Math.min(Math.max(70,h*(.14+random()*.12)),Math.max(0,h-2*margin));
 const endY=Math.max(margin,py-rise);
 const startY=endY===margin&&py-margin<rise?Math.min(h-margin,py+rise*.8):py;
 const drift=(random()-.5)*Math.min(140,w*.28);
 return {x:px,y:startY,endX:bound(px+drift,margin,Math.max(margin,w-margin)),endY,
  started:now,duration:.78+random()*.24,hue:[43,190,268,16][Math.min(3,Math.floor(random()*4))]??43,choice};
}
export function fireworkFlightPoint(f:FireworkFlight,t:number){
 const u=bound(t,0,1),s=1-u,dx=f.endX-f.x,dy=f.endY-f.y;
 // A cubic rocket arc, fast out of the hand and curving toward the burst.
 return {x:s*s*s*f.x+3*s*s*u*(f.x+dx*.05)+3*s*u*u*(f.endX-dx*.20)+u*u*u*f.endX,
  y:s*s*s*f.y+3*s*s*u*(f.y+dy*.36)+3*s*u*u*(f.endY-dy*.22)+u*u*u*f.endY};
}
