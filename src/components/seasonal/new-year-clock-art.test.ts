import {describe,expect,it} from "vitest";
import {GREETING_WINDOW_MS,GREETING_DURATION_MS,GREETING_WIPE_MS,greetingSequence,localClockFace,clockReadoutMode} from "@/lib/header-clock";
import {nextLocalNewYear,zonedNewYearMidnight} from "@/lib/utc-clock";
import {paintLivingClock,skyColors} from "./new-year-clock-art";

/** Capture the actual text painted by the clock, not just helper values.
 * The remaining Canvas operations are irrelevant to this regression. */
function readout(wall:number,target:number,zone:string,preview=false,animated=true){
 const text:string[]=[];
 const ctx=new Proxy({},{
  get(_,key){
   if(key==="fillText")return (value:string)=>text.push(value);
   if(key==="measureText")return (value:string)=>({width:value.length*9});
   return ()=>{};
  },
  set(){return true;}
 }) as CanvasRenderingContext2D;
 const face=localClockFace(wall,zone);
 paintLivingClock(ctx,{cx:195,cy:320,radius:180},skyColors(false),
  {anchor:new Date(wall),targetMs:target,year:face.year,angles:face.angles,zone,preview},wall,0,0,false,false,animated,"inscription");
 return text;
}

describe("finite New Year clock inscription",()=>{
 for(const zone of ["America/Sao_Paulo","Asia/Kathmandu","Pacific/Kiritimati","UTC"]){
  it(`returns to normal time after the local midnight window in ${zone}`,()=>{
   const midnight=zonedNewYearMidnight(2027,zone);
   expect(nextLocalNewYear(midnight+60000,zone)).toBe(midnight);
   expect(clockReadoutMode(midnight-1,midnight)).toBe("countdown");
   expect(clockReadoutMode(midnight,midnight)).toBe("greeting");
   expect(clockReadoutMode(midnight+GREETING_WINDOW_MS-1,midnight)).toBe("greeting");
   expect(clockReadoutMode(midnight+GREETING_WINDOW_MS,midnight)).toBe("time");
   for(const [offset,time] of [[GREETING_WINDOW_MS,"00:00:19"],[60000,"00:01:00"],[43200000,"12:00:00"]] as const){
    for(const animated of [true,false]){
     const wall=midnight+offset;
     expect(readout(wall,nextLocalNewYear(wall,zone),zone,false,animated)).toEqual(["2027","HORA LOCAL",time]);
    }
   }
  });
 }
 it("expires preview using virtual wall time, not the device date",()=>{
  const zone="Asia/Kathmandu",target=zonedNewYearMidnight(2027,zone);
  expect(readout(target+2000,target,zone,true,false)).toContain("PRÉVIA DA VIRADA");
  expect(readout(target+GREETING_WINDOW_MS,target,zone,true,false)).toEqual(["2027","HORA LOCAL","00:00:19"]);
 });
 it("wipes the final greeting before expiration; reduced motion schedules the same cutoff",()=>{
  const exit=GREETING_DURATION_MS-GREETING_WIPE_MS;
  expect(greetingSequence(exit-1,true,2027)).toMatchObject({text:"Obrigado por levar o Roforge para o seu 2027",beam:false,next:exit});
  expect(greetingSequence(exit+175,true,2027)).toMatchObject({beam:true,wipe:.5,next:GREETING_DURATION_MS});
  expect(greetingSequence(GREETING_DURATION_MS,true,2027)).toMatchObject({text:"",moving:false,beam:false});
  expect(greetingSequence(0,false,2027).next).toBe(GREETING_DURATION_MS);
  expect(greetingSequence(GREETING_DURATION_MS,false,2027).text).toBe("");
 });
});
