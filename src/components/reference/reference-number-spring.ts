import {letterSweepStep,type LetterSweep} from "@/lib/reference-number-motion";

const SPRING_MS=640;
export const METRIC_STEP_MS=43;
export const METRIC_PULSE_TAIL_MS=760+4*45+1250;

const pose=(offset:number,y:number,x:number,stretch:number,skew:number):Keyframe=>({
 offset,"--metric-lift":y,"--metric-sx":x,"--metric-sy":stretch,"--metric-skew":skew,
});
const springFrames:Keyframe[]=[
 {...pose(0,0,0,0,0),filter:"none"},
 {...pose(.19,-.23,-.26,.68,-12),filter:"brightness(1.8) drop-shadow(0 0 7px #ff964f)"},
 {...pose(.41,.10,.20,-.30,8),filter:"brightness(1.2)"},
 pose(.64,-.065,-.07,.17,-3),
 pose(.82,0,.035,-.06,0),
 {...pose(1,0,0,0,0),filter:"none"},
];

// Same spring shape, easing and stagger as metric-letter-spring, but each
// pulse has its own clock on the existing glyph instead of remounting the word.
export function startMetricNameSpring(letters:NodeListOf<HTMLElement>,from:LetterSweep,weight:number) {
 const animations:Animation[]=[];
 const weightDelta=Math.max(0,900-weight);
 letters.forEach((letter,index)=>{
  if(typeof letter.animate!=="function")return;
  const options:KeyframeAnimationOptions={
   duration:SPRING_MS,delay:letterSweepStep(letters.length,index,from)*METRIC_STEP_MS,
   easing:"cubic-bezier(.2,.7,.3,1)",composite:"accumulate",
  };
  // The registered CSS channels sum their offsets. The paint bounds keep
  // scale positive even if enough simultaneous peaks would invert the glyph.
  animations.push(letter.animate(springFrames,options));
  if(weightDelta>0) animations.push(letter.animate([
   {offset:0},{offset:.19,fontWeight:String(weightDelta)},{offset:1},
  ],options));
 });
 return animations;
}

export const metricIonClock=(at:number, now:number)=>Math.max(0,now-at);
export const metricSlotStep=(length:number,slotFromRight:number,from:LetterSweep)=>
 letterSweepStep(length,Math.max(0,length-1-slotFromRight),from);
