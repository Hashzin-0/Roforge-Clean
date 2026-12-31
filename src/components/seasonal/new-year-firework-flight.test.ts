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
 it("launches exactly at the touch and bursts above it",()=>{
  const f=makeFireworkFlight(180,420,390,844,100,{launch:0,burst:-1},()=>.5);
  expect(f.x).toBe(180);expect(f.y).toBe(420);expect(f.endY).toBeLessThan(f.y);
  expect(f.visibleAscent).toBe(true);
  expect(fireworkFlightPoint(f,0)).toEqual({x:f.x,y:f.y});
  expect(fireworkFlightPoint(f,1)).toEqual({x:f.endX,y:f.endY});
  const mid=fireworkFlightPoint(f,.5);expect(mid.y).toBeLessThan(f.y);expect(mid.y).toBeGreaterThan(f.endY);
 });
 it("bursts at the touch without a visible tail in header/hero or near viewport top",()=>{
  for(const [y,top] of [[350,true],[1,false]] as const){
   const f=makeFireworkFlight(2,y,320,700,0,{launch:0,burst:-1},()=>.8,top);
   expect(f.visibleAscent).toBe(false);
   expect([f.x,f.y,f.endX,f.endY]).toEqual([2,y,2,y]);
   expect(f.duration).toBeGreaterThan(.78);expect(f.choice.launch).toBe(0);
  }
 });
 it.each([[320,700],[390,844],[1440,900]])("varies rise within visible headroom at %i × %i",(w,h)=>{
  const flight=(y:number,r:number)=>makeFireworkFlight(w/2,y,w,h,0,{launch:0,burst:-1},()=>r);
  const bottom=[.01,.50,.99].map(r=>flight(h*.85,r));
  const heights=bottom.map(f=>f.y-f.endY);
  expect(heights[0]).toBeLessThan(heights[1]);expect(heights[1]).toBeLessThan(heights[2]);
  for(const f of bottom){
   expect(f.visibleAscent).toBe(true);expect(f.x).toBe(w/2);expect(f.y).toBe(h*.85);
   expect(f.endY).toBeGreaterThan(0);expect(f.endY).toBeLessThan(f.y);
   expect(fireworkFlightPoint(f,1)).toEqual({x:f.endX,y:f.endY});
  }
  const middle=[.01,.99].map(r=>flight(h*.5,r));
  expect(middle[0].y-middle[0].endY).toBeLessThan(middle[1].y-middle[1].endY);
  expect(middle[1].y-middle[1].endY).toBeLessThan(heights[2]);
  const top=flight(1,.99);expect(top.visibleAscent).toBe(false);expect(top.endY).toBe(1);
 });
 it("keeps bounded height jitter independent of the selected band",()=>{
  const values=(jitter:number)=>{let n=0;return ()=>n++===0?.5:jitter;};
  const a=makeFireworkFlight(180,700,390,844,0,{launch:0,burst:-1},values(.1));
  const b=makeFireworkFlight(180,700,390,844,0,{launch:0,burst:-1},values(.9));
  expect(a.y-a.endY).toBeLessThan(b.y-b.endY);
  expect((b.y-b.endY)/(a.y-a.endY)).toBeLessThan(1.4);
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
