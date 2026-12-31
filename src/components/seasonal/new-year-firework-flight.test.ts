import {describe,expect,it} from "vitest";
import {createFireworkPicker,fireworkFlightPoint,makeFireworkFlight,nextFireworkVariant} from "./new-year-firework-flight";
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
 it("starts at the touch and follows a bounded ascending arc",()=>{
  const f=makeFireworkFlight(180,420,390,844,100,{launch:0,burst:-1},()=>.5);
  expect(f.x).toBe(180);expect(f.y).toBe(420);expect(f.endY).toBeLessThan(f.y);
  expect(fireworkFlightPoint(f,0)).toEqual({x:f.x,y:f.y});
  expect(fireworkFlightPoint(f,1)).toEqual({x:f.endX,y:f.endY});
  const mid=fireworkFlightPoint(f,.5);expect(mid.y).toBeLessThan(f.y);expect(mid.y).toBeGreaterThan(f.endY);
 });
 it("has room for an ascent at the top edge without leaving the viewport",()=>{
  const f=makeFireworkFlight(2,1,320,700,0,{launch:0,burst:-1},()=>.8);
  expect(f.y).toBeGreaterThan(f.endY);expect(f.endY).toBeGreaterThanOrEqual(0);
  expect(f.endX).toBeGreaterThanOrEqual(0);expect(f.endX).toBeLessThanOrEqual(320);
 });
 it("does not launch on scrolling, dragging, or long presses",()=>{
  const a={x:10,y:20,at:0,travel:0};
  expect(isFireworkTap(a,{x:11,y:21,at:80})).toBe(true);
  expect(isFireworkTap({...a,travel:30},{x:10,y:20,at:200})).toBe(false);
  expect(isFireworkTap(a,{x:10,y:45,at:200})).toBe(false);
  expect(isFireworkTap(a,{x:10,y:20,at:800})).toBe(false);
 });
});
