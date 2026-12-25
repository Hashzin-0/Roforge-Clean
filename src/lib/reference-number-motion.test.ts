import {describe,expect,it} from "vitest";
import {impactSweep,letterSweepStep,lightning,lowerMetric,recoverMetric,sourceSweep} from "./reference-number-motion";

const steps=(word:string,side:Parameters<typeof letterSweepStep>[2])=>
 Array.from(word,(_,i)=>letterSweepStep(Array.from(word).length,i,side));

describe("Homepage metric lightning",()=>{
 it("crosses zero on impact and recovers exactly to the real count",()=>{
  expect([1,0,-1].map(n=>lowerMetric(n,1,0))).toEqual([0,-1,-2]);
  let value=-217;
  for(let i=0;i<150;i++)value=recoverMetric(value,28);
  expect(value).toBe(28);
 });
 it("keeps a small single-hit step but accelerates sustained holds",()=>{
  expect(lowerMetric(2000,2000,0)).toBe(1999);
  expect(lowerMetric(2000,2000,8)).toBeLessThan(1970);
  expect(lowerMetric(-20,2000,40)).toBe(lowerMetric(-20,2000,10));
 });
 it("emits from the correct side or from the precise odd/even median",()=>{
  expect([0,1,2].map(i=>sourceSweep(i,3))).toEqual(["left","center","right"]);
  expect(steps("Agentes","center")).toEqual([3,2,1,0,1,2,3]);
  expect(steps("Skills","center")).toEqual([2,1,0,0,1,2]);
 });
 it("never produces invalid SVG endpoints across close and long strikes",()=>{
  let seed=412;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
  for(let i=0;i<160;i++){
   const bolt=lightning([40,20],[40+i*6,20+i%7],random);
   expect([bolt.ribbon,bolt.core,bolt.line].join(" ")).not.toMatch(/NaN|Infinity/);
  }
 });
 it("uses incoming horizontal direction rather than the text length",()=>{
  expect(impactSweep(10,35,0,2)).toBe("left");
  expect(impactSweep(35,10,2,0)).toBe("right");
  expect(impactSweep(10,10,2,0)).toBe("right");
  expect(steps("MCP","right")).toEqual([2,1,0]);
  expect(steps("Skills","left")).toEqual([0,1,2,3,4,5]);
 });
});
