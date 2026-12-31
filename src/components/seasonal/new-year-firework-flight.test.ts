import {describe,expect,it} from "vitest";
import {createFireworkPicker,fireworkFlightPhase,fireworkFlightPoint,makeFireworkFlight,nextFireworkVariant} from "./new-year-firework-flight";
import {isFireworkTap} from "./new-year-cursor-fireworks";

describe("New Year pointer fireworks",()=>{
 it("independently excludes the previous launch and previous burst, even with identical randomness",()=>{
  const p=createFireworkPicker(()=>.3);
  let l=-1,b=-1;
  for(let i=0;i<500;i++){
   const next=p.launch(),burst=p.burst();
   expect(next).not.toBe(l);expect(burst).not.toBe(b);
   expect(next).toBeGreaterThanOrEqual(0);expect(next).toBeLessThan(4);
   expect(burst).toBeGreaterThanOrEqual(0);expect(burst).toBeLessThan(5);
   l=next;b=burst;
  }
  expect(nextFireworkVariant(1,0,()=>.9)).toBe(0);
  expect(()=>nextFireworkVariant(0,undefined)).toThrow();
 });
 it("chooses the burst in actual burst order, independently of launch order",()=>{
  const p=createFireworkPicker(()=>.7);
  const first=p.launch(),second=p.launch(),a=p.burst(),b=p.burst();
  expect(first).not.toBe(second);expect(a).not.toBe(b);
 });
 it("ends exactly at the touch and follows an ascending arc",()=>{
  const f=makeFireworkFlight(180,420,390,844,100,{launch:0,burst:-1},()=>.5);
  expect(f.endX).toBe(180);expect(f.endY).toBe(420);expect(f.endY).toBeLessThan(f.y);
  expect(f.visibleAscent).toBe(true);
  expect(fireworkFlightPoint(f,0)).toEqual({x:f.x,y:f.y});
  expect(fireworkFlightPoint(f,1)).toEqual({x:f.endX,y:f.endY});
  const mid=fireworkFlightPoint(f,.5);expect(mid.y).toBeLessThan(f.y);expect(mid.y).toBeGreaterThan(f.endY);
 });
 it("shows no tail at the top edge, but still retains the exact burst and launch duration",()=>{
  const f=makeFireworkFlight(2,1,320,700,0,{launch:0,burst:-1},()=>.8);
  expect(f.visibleAscent).toBe(false);
  expect(f.x).toBe(2);expect(f.y).toBe(1);
  expect(f.endX).toBe(2);expect(f.endY).toBe(1);
  expect(f.duration).toBeGreaterThan(.78);
  expect(f.choice.launch).toBe(0);
 });
 it.each([[320,700],[390,844],[1440,900]])("varies rise low/medium/high for %i × %i, always exploding on the touch",(w,h)=>{
  const levels=[.20,.50,.85].map(k=>makeFireworkFlight(w/2,h*k,w,h,0,{launch:0,burst:-1},()=>.5));
  expect(levels.every(f=>f.visibleAscent)).toBe(true);
  const heights=levels.map(f=>f.y-f.endY);
  expect(heights[0]).toBeLessThan(heights[1]);expect(heights[1]).toBeLessThan(heights[2]);
  for(const f of levels){expect(f.endX).toBe(w/2);expect(fireworkFlightPoint(f,1)).toEqual({x:f.endX,y:f.endY});}
  const [a,b]=[.1,.9].map(r=>makeFireworkFlight(w/2,h*.5,w,h,0,{launch:0,burst:-1},()=>r));
  expect(a.y-a.endY).toBeLessThan(b.y-b.endY);
  expect(a.endY).toBe(h*.5);expect(b.endY).toBe(h*.5);
 });
 it("uses distinct moderate ascent speeds, with a silent apex interval before synchronized burst",()=>{
  const flights=[.1,.5,.9].map(r=>makeFireworkFlight(180,420,390,844,100,{launch:0,burst:-1},()=>r));
  expect(flights[0].duration).toBeLessThan(.75);
  expect(flights[1].duration).toBeGreaterThan(.8);expect(flights[1].duration).toBeLessThan(.94);
  expect(flights[2].duration).toBeGreaterThan(1);expect(flights[2].duration).toBeLessThan(1.15);
  for(const f of flights){
   const arrives=f.started+f.duration*1000,explodes=arrives+f.apexWait*1000;
   expect(f.apexWait).toBeGreaterThanOrEqual(.12);expect(f.apexWait).toBeLessThanOrEqual(.22);
   expect(fireworkFlightPhase(f,arrives-1).ascent).toBeLessThan(1);
   const waiting=fireworkFlightPhase(f,arrives+f.apexWait*500);
   expect(waiting).toMatchObject({ascent:1,waiting:true});expect(waiting.burst).toBeLessThan(0);
   expect(fireworkFlightPhase(f,explodes-1).burst).toBeLessThan(0);
   expect(fireworkFlightPhase(f,explodes+1).burst).toBeGreaterThan(0);
  }
 });
 it("does not launch on scrolling, dragging, or long presses",()=>{
  const a={x:10,y:20,at:0,travel:0};
  expect(isFireworkTap(a,{x:11,y:21,at:80})).toBe(true);
  expect(isFireworkTap({...a,travel:30},{x:10,y:20,at:200})).toBe(false);
  expect(isFireworkTap(a,{x:10,y:45,at:200})).toBe(false);
  expect(isFireworkTap(a,{x:10,y:20,at:800})).toBe(false);
 });
});
