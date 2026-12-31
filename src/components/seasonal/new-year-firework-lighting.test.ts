import {describe,expect,it} from "vitest";
import {fireworkLightRGB,fireworkLightStrength,emitFireworkLight} from "./new-year-firework-lighting";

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
});
