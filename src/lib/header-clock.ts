import {browserTimeZone,zonedCalendar} from "./utc-clock";

export const YEAR_ROLL_MS=700;
export const padClock=(n:number)=>String(n).padStart(2,"0");

/** Wall-clock hands use the visitor's IANA zone, never a fixed UTC offset.
 * Seconds are quantized before calculation: the hand never sweeps between ticks. */
export function localClockFace(nowMs:number,zone=browserTimeZone()){
 const p=zonedCalendar(Math.floor(nowMs/1000)*1000,zone);
 const second=p.second,minute=p.minute+second/60,hour=p.hour%12+minute/60;
 return {...p,angles:{hour:hour*30,minute:minute*6,second:second*6},
  time:`${padClock(p.hour)}:${padClock(p.minute)}:${padClock(second)}`};
}

/** Only the first local midnight of January 1 rolls the year. The duration
 * is shared with the ceremony so the wave cannot precede the last digit. */
export function localYearRoll(nowMs:number,zone=browserTimeZone()){
 const p=zonedCalendar(nowMs,zone);
 const elapsed=((nowMs%1000)+1000)%1000;
 if(p.month!==1||p.day!==1||p.hour!==0||p.minute!==0||p.second!==0||elapsed>=YEAR_ROLL_MS)return null;
 return {from:p.year-1,to:p.year,elapsed};
}
export const yearRollProgress=(elapsed:number)=>Math.max(0,Math.min(1,elapsed/YEAR_ROLL_MS));
export const waveDelayAfterYearRoll=(elapsedSinceMidnight:number)=>Math.max(0,YEAR_ROLL_MS-elapsedSinceMidnight);

export const NEW_YEAR_GREETING="Feliz Ano Novo";
export const GREETING_START_MS=YEAR_ROLL_MS;
export const GREETING_WINDOW_MS=19000;
export const GREETING_DURATION_MS=GREETING_WINDOW_MS-GREETING_START_MS;
/** The ceremony keeps its original midnight target; presentation alone
 * expires at the end of the window, including virtual preview time. */
export function clockReadoutMode(nowMs:number,targetMs:number){
 const since=nowMs-targetMs;
 return since<0?"countdown":since<GREETING_WINDOW_MS?"greeting":"time";
}
export const GREETING_ANIMATION_MS=2400;
export const greetingRevealDuration=(text:string)=>680+Math.max(0,Array.from(text).length-1)*36;
export function greetingLineRanges(text:string,maxChars:number){
 const chars=Array.from(text),lines:Array<{start:number;end:number}>=[];
 const limit=Math.max(1,Math.floor(maxChars));let start=0;
 while(start<chars.length){
  let end=Math.min(chars.length,start+limit);
  if(end<chars.length){let space=end;while(space>start&&chars[space]!==" ")space--;
   if(space>start)end=space;}
  lines.push({start,end});start=end;while(chars[start]===" ")start++;
 }
 return lines;
}
/** A deterministic scramble: each glyph rises, overshoots slightly and
 * settles into its own final letter. Spaces retain their exact advance. */
export function greetingGlyphs(elapsed:number,animated=true,message=NEW_YEAR_GREETING){
 const text=Array.from(message),alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
 return text.map((char,index)=>{
  const p=animated?Math.max(0,Math.min(1,(elapsed-index*36)/680)):1;
  const q=p-1,ease=1+2.2*q*q*q+1.2*q*q;
  const frame=Math.floor(Math.max(0,elapsed)/42);
  const glyph=char===" "||p>=1?char:alphabet[(index*17+frame*11)%alphabet.length];
  return {char:glyph,y:1-ease,opacity:char===" "?1:p,scale:.94+.06*ease};
 });
}

/** Times are relative to the end of the year roll. A short left-to-right
 * beam clears each message before the next set of letters is revealed. */
export const GREETING_WIPE_MS=350;
const GREETING_STAGES=[
 {text:"Feliz Ano Novo",start:0,wipe:2700},
 {text:"Muitas felicidades",start:3050,wipe:5750},
 {text:"Boas festas e um ótimo ano",start:6100,wipe:8800},
] as const;
export function greetingSequence(elapsed:number,animated=true,year=0){
 const t=Math.max(0,elapsed);
 if(t>=GREETING_DURATION_MS)return {text:"",age:0,wipe:1,beam:false,moving:false,next:Infinity};
 if(!animated)return {text:NEW_YEAR_GREETING,age:GREETING_ANIMATION_MS,wipe:0,beam:false,moving:false,next:GREETING_DURATION_MS};
 const stage=t>=9150?{text:`Obrigado por levar o Roforge para o seu ${year}`,start:9150,wipe:GREETING_DURATION_MS-GREETING_WIPE_MS}:
  GREETING_STAGES[2].start<=t?GREETING_STAGES[2]:GREETING_STAGES[1].start<=t?GREETING_STAGES[1]:GREETING_STAGES[0];
 const age=t-stage.start,wipe=Math.max(0,Math.min(1,(t-stage.wipe)/GREETING_WIPE_MS));
 const beam=t>=stage.wipe&&t<stage.wipe+GREETING_WIPE_MS;
 const revealEnd=stage.start+greetingRevealDuration(stage.text);
 const next=t<revealEnd?revealEnd:
  t<stage.wipe?stage.wipe:stage.wipe+GREETING_WIPE_MS;
 return {text:stage.text,age,wipe,beam,moving:t<revealEnd||beam,next};
}
