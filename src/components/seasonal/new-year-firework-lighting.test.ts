import {describe,expect,it} from "vitest";
import {fireworkLightRGB,fireworkLightStrength,emitFireworkLight,textPlacement} from "./new-year-firework-lighting";

describe("firework surface lighting",()=>{
 it("uses the burst palette in hex, rgb and hsl formats",()=>{
  expect(fireworkLightRGB("#fa0")).toEqual([255,170,0]);
  expect(fireworkLightRGB("rgb(20, 40, 60)")).toEqual([20,40,60]);
  expect(fireworkLightRGB("hsl(120, 100%, 50%)")).toEqual([0,255,0]);
  expect(fireworkLightRGB("hsl(240, 100%, 50%)")).toEqual([0,0,255]);
 });
 it("falls off smoothly in space and time and vanishes outside the envelope",()=>{
  const source=fireworkLightStrength(0,400,0);
  expect(source).toBe(1);
  expect(fireworkLightStrength(100,400,0)).toBeLessThan(source);
  expect(fireworkLightStrength(100,400,800)).toBeLessThan(fireworkLightStrength(100,400,0));
  expect(fireworkLightStrength(400,400,0)).toBe(0);
  expect(fireworkLightStrength(0,400,1600)).toBe(0);
  expect(fireworkLightStrength(0,0,0)).toBe(0);
 });
 it("is safe to emit during server rendering",()=>expect(()=>emitFireworkLight({x:1,y:2,color:"#fff"})).not.toThrow());
 it("preserves the composed orientation/scale of animated glyphs instead of flattening their bounds",()=>{
  const r=30*Math.PI/180,a=Math.cos(r)*1.3,b=Math.sin(r)*1.3,c=-Math.sin(r)*.8,d=Math.cos(r)*.8;
  const w=43,h=30,left=12,top=70;
  const p=textPlacement({left,top,width:Math.abs(a)*w+Math.abs(c)*h,height:Math.abs(b)*w+Math.abs(d)*h},{a,b,c,d},44,31);
  expect(p.width).toBeCloseTo(w);expect(p.height).toBeCloseTo(h);
  expect(p.matrix.slice(0,4)).toEqual([a,b,c,d].map(x=>expect.closeTo(x,8)));
  expect(p.matrix[4]).toBeCloseTo(left-c*h);expect(p.matrix[5]).toBeCloseTo(top);
 });
 it("keeps 45-degree orientations stable even when the bounds cannot uniquely recover local size",()=>{
  const s=Math.SQRT1_2,w=30,h=40;
  const p=textPlacement({left:0,top:0,width:s*(w+h),height:s*(w+h)},{a:s,b:s,c:-s,d:s},w,h);
  expect(p.matrix[0]).toBeCloseTo(s);expect(p.matrix[1]).toBeCloseTo(s);
  expect(p.matrix[2]).toBeCloseTo(-s);expect(p.matrix[4]).toBeCloseTo(s*h);
 });
});
