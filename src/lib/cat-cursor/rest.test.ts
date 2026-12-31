import {describe,expect,it} from "vitest";
import {createPetRest,petRestLimits,type PetRestClip} from "./rest";

function replay(random:()=>number){
 const rest=createPetRest(random), edges:[number,PetRestClip][]=[];
 const initial=rest.start();
 if(initial)edges.push([0,initial]);
 for(let time=50;time<=24000;time+=50){
  const next=rest.advance(50,undefined);
  if(next)edges.push([time,next]);
  if(next==="lieDown")break;
 }
 return {rest,edges};
}

describe("cursor pet awake rest",()=>{
 it("requests one sit on entry and never replays the same phase when the draw repeats",()=>{
  const rest=createPetRest(()=>0);
  expect(rest.start()).toBe("sit");
  expect(rest.start()).toBeNull();
  expect(rest.advance(770,"sit")).toBeNull();
  expect(rest.advance(800,"sit")).toBeNull();
  expect(rest.advance(1550,"sit")).toBe("loading");
  expect(rest.start()).toBeNull();
  expect(rest.advance(1250,"loading")).toBe("sit");
 });
 it("gives different idle orders and dwell timings to different draws",()=>{
  const low=replay(()=>.05), high=replay(()=>.9);
  expect(low.edges).not.toEqual(high.edges);
  expect(low.edges).toContainEqual([3300,"loading"]);
  for(const {edges} of [low,high]){
   expect(edges[0]).toEqual([0,"sit"]);
   expect(edges.some(([,clip])=>clip==="loading")).toBe(true);
   expect(edges.at(-1)?.[1]).toBe("lieDown");
   expect(edges.every(([,clip],i)=>i===0||clip!==edges[i-1][1])).toBe(true);
  }
  expect(high.edges.at(-1)?.[0]).toBeGreaterThan(low.edges.at(-1)?.[0]??0);
 });
 it("chooses the standing idle sometimes without skipping loading or lying down",()=>{
  const {edges}=replay(()=>.999);
  expect(edges.some(([,clip])=>clip==="idle")).toBe(true);
  expect(edges.some(([,clip])=>clip==="loading")).toBe(true);
  expect(edges.at(-1)?.[1]).toBe("lieDown");
 });
 it("does not sleep before fatigue, requests lying once, and waits for the real sleep clip",()=>{
  const {rest,edges}=replay(()=>0);
  expect(edges.at(-1)?.[0]).toBeGreaterThanOrEqual(petRestLimits.fatigue[0]);
  expect(rest.phase).toBe("lieDown");
  expect(rest.advance(4000,"lieDown")).toBeNull();
  expect(rest.phase).toBe("lieDown");
  expect(rest.advance(15,"sleep")).toBeNull();
  expect(rest.phase).toBe("sleep");
  expect(rest.advance(15000,"sleep")).toBeNull();
 });
 it("retains fatigue across a passive trip to the corner and resets it only on waking",()=>{
  let samples=0;
  const rest=createPetRest(()=>{samples++;return .5;});
  expect(rest.start()).toBe("sit");
  rest.advance(1320,"sit");
  const before=rest.fatigue;
  rest.pause();
  expect(rest.advance(16000,undefined)).toBeNull();
  expect(rest.fatigue).toBe(before);
  const atCorner=samples;
  expect(rest.start()).toBe("sit");
  expect(samples).toBe(atCorner+1); // a new dwell, same fatigue threshold
  expect(rest.fatigue).toBe(before);
  rest.wake();
  expect(rest.fatigue).toBe(0);
  const atWake=samples;
  expect(rest.start()).toBe("sit");
  expect(samples).toBe(atWake+2); // a fresh threshold and dwell
 });
});
