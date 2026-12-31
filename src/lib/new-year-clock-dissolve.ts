import {smooth01} from "./new-year-finale";

export const FINALE_CLOCK_LAYERS=["plate","orbits","gear0","gear1","gear2","gear3","sweep","hour","minute","second","hub","inscription"] as const;
export type FinaleClockLayer=typeof FINALE_CLOCK_LAYERS[number];
// Each independently painted part breaks into seeded grains. The hands remain
// intact through the bell and disappear last; no piece is scaled or rebuilt.
const WINDOWS:Record<FinaleClockLayer,readonly [number,number]>={
 plate:[25100,27400],orbits:[25120,27100],
 gear0:[25130,26700],gear1:[25300,27000],gear2:[25200,26900],gear3:[25400,27100],
 sweep:[25300,27200],inscription:[25500,27300],
 hour:[26100,27800],minute:[26200,27900],second:[26300,28000],hub:[26500,28000]
};
export function clockDissolveProgress(part:FinaleClockLayer,elapsed:number){
 const [start,end]=WINDOWS[part];return smooth01((elapsed-start)/(end-start));
}
function hash(x:number,y:number,seed:number){
 let n=Math.imul(x+seed,374761393)^Math.imul(y-seed,668265263);
 n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;
}
function noise(x:number,y:number,seed:number){
 const ix=Math.floor(x),iy=Math.floor(y),fx=smooth01(x-ix),fy=smooth01(y-iy);
 const a=hash(ix,iy,seed)*(1-fx)+hash(ix+1,iy,seed)*fx;
 const b=hash(ix,iy+1,seed)*(1-fx)+hash(ix+1,iy+1,seed)*fx;
 return a*(1-fy)+b*fy;
}
/** Stable multiscale breakup: adjacent grains cluster into little islands,
 * while a fine seeded component prevents a smooth wipe or a repeating grid. */
export function clockGrainThreshold(part:FinaleClockLayer,x:number,y:number){
 const seed=FINALE_CLOCK_LAYERS.indexOf(part)*97+17;
 return .50*noise(x/15,y/15,seed)+.22*noise(x/4,y/4,seed+23)+.28*hash(x,y,seed+71);
}
export function clockGrainAlpha(threshold:number,progress:number){
 if(progress<=0)return 255;if(progress>=1)return 0;
 return Math.round(255*smooth01((threshold-progress*1.16+.08)/.16));
}
