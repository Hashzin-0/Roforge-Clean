/** All times are milliseconds after the visitor's local midnight. One shared
 * timeline drives the WebGL pieces, canvas fireworks, text and final bell. */
export const FINALE_LAUNCH=17600;
export const FINALE_BURST=19300;
export const FINALE_CLOCK_IN=19800;
export const FINALE_SPIN=23400;
export const FINALE_BELL=25100;
export const FINALE_HANDS_OUT=26000;
export const FINALE_END=28000;
export const clamp01=(n:number)=>Math.max(0,Math.min(1,n));
export const smooth01=(n:number)=>{const p=clamp01(n);return p*p*(3-2*p);};
export type ClockPartGroup="case"|"dial"|"movement"|"cap"|"hands";
export function clockPartGroup(name:string):ClockPartGroup{
 if(name.startsWith("hand_"))return "hands";
 if(name==="center_cap")return "cap";
 if(/^(gear_|movement_)/.test(name))return "movement";
 if(/^(dial|hour_indices|minute_indices|numeral_)/.test(name))return "dial";
 return "case";
}
const SHRINK:Record<ClockPartGroup,readonly [number,number]>={
 case:[20100,21300],dial:[20800,22200],movement:[21700,23200],
 cap:[23000,23500],hands:[FINALE_HANDS_OUT,27200],
};
export function finalePartScale(group:ClockPartGroup,t:number,index=0){
 const [start,end]=SHRINK[group],stagger=group==="hands"?index*35:Math.min(260,index*13);
 return 1-smooth01((t-start-stagger)/Math.max(1,end-start-stagger));
}
/** The last sweep travels at least one full turn, then lands at 12, not at
 * the visitor's current second. Angle values are unwrapped clockwise radians. */
export function finaleHandAngle(initial:number,t:number){
 const p=smooth01((t-FINALE_SPIN)/(FINALE_BELL-FINALE_SPIN));
 const full=2*Math.PI,finish=(Math.floor(initial/full)+2)*full;
 return initial+(finish-initial)*p;
}
export function finaleStage(t:number){
 return {covering:t>=FINALE_BURST&&t<FINALE_END,
  launch:clamp01((t-FINALE_LAUNCH)/(FINALE_BURST-FINALE_LAUNCH)),
  burst:clamp01((t-FINALE_BURST)/(FINALE_CLOCK_IN-FINALE_BURST+1250)),
  clock: t>=FINALE_CLOCK_IN&&t<FINALE_END,
  greeting:t>=FINALE_BELL&&t<FINALE_END,
  greetingOpacity:1-smooth01((t-27300)/(FINALE_END-27300)),
  ended:t>=FINALE_END};
}
