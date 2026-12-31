import {describe,expect,it} from "vitest";
import {cornerDepth,cssLength,contentMotion,topEnvelope,flattenOutline} from "./snow-surface-geometry";
import {rollingRadius,rollAlong} from "./snow-rolling";
import {depositSnow,gatherSnow,type SnowEngine} from "./snow-surface-engine";

describe("superfície real da neve",()=>{
 it("preserva chanfros, círculos, superelipses e recortes côncavos",()=>{
  expect(cornerDepth(0,20,20,"bevel")).toBe(20);
  expect(cornerDepth(10,20,20,"bevel")).toBe(10);
  expect(cornerDepth(20,20,20,"bevel")).toBe(0);
  expect(cornerDepth(10,20,20,"round")).toBeCloseTo(2.6795,3);
  expect(cornerDepth(10,20,20,"squircle")).toBeLessThan(cornerDepth(10,20,20,"round"));
  expect(cornerDepth(10,20,20,"scoop")).toBeGreaterThan(cornerDepth(10,20,20,"bevel"));
  expect(cssLength("calc(50% - 4px)",100)).toBe(46);
 });
 it("segue a linha chanfrada e não cria ponte entre contornos separados",()=>{
  const a=topEnvelope([{x:0,y:10},{x:10,y:0},{x:30,y:0},{x:50,y:20}],0,5,11);
  expect([...a]).toEqual([10,5,0,0,0,0,0,5,10,15,20]);
  const b=topEnvelope([{x:0,y:4},{x:4,y:4},{x:20,y:7},{x:24,y:7}],0,2,13,6);
  expect(Number.isNaN(b[5])).toBe(true);expect(b[11]).toBe(7);
 });
 it("achata curvas e chanfros reais sem ligar subcaminhos separados",()=>{
  const pts=flattenOutline("M 0 10 L 10 0 Q 15 0 20 5 L 30 5 Z M 50 1 H 60 V 8 Z")!;
  expect(pts.length).toBeGreaterThan(15);
  const top=topEnvelope(pts,0,2,31,12);
  expect(top[5]).toBeCloseTo(0,2);expect(Number.isNaN(top[20])).toBe(true);
  expect(flattenOutline("m 0 0 l 10 10")).toBeNull();
 });
 it("não confunde rolagem com movimento que derruba neve",()=>{
  expect(contentMotion(-4,-120,4,120,false)).toEqual({x:0,y:0});
  expect(contentMotion(0,-120,0,120,true)).toEqual({x:0,y:-120});
  expect(contentMotion(3,-118,0,120,false)).toEqual({x:3,y:2});
 });
 it("retira neve da mesma superfície e acumula massa ao arrastar",()=>{
  const heights=new Float32Array(25);for(let i=0;i<25;i++)depositSnow(heights,i,1,3);
  const surface={roll:(x:number)=>gatherSnow(heights,Math.round(x),2)} as unknown as SnowEngine;
  const mass=rollAlong(surface,{x:1,y:0},{x:23,y:0},0);
  expect(mass).toBeGreaterThan(0);expect(rollingRadius(mass)).toBeGreaterThan(rollingRadius(0));
  expect(heights[12]).toBeLessThan(1);
 });
});
