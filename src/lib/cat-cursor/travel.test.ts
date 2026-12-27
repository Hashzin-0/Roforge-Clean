import {describe,expect,it} from "vitest";
import {advancePet,trailBehind,trailGoal,pawForPress,petChaseReach,petHoldMs} from "./travel";

describe("pet movement and press mapping",()=>{
 it("starts at the rendered position and approaches an upward target without passing it",()=>{
  let point={x:70,y:320};const target={x:70,y:42};
  for(let i=0;i<100;i++){
   const next=advancePet(point,target,1/30,petChaseReach);
   expect(next.point.y).toBeLessThanOrEqual(point.y);
   expect(next.point.y).toBeGreaterThanOrEqual(target.y+petChaseReach-1e-8);
   expect(point.y-next.point.y).toBeLessThan(19);point=next.point;
  }
  expect(point.y).toBeCloseTo(64);
 });
 it("takes the trailing side for each direction without displacing the aim",()=>{
  const aim={x:80,y:100};
  expect(trailGoal(aim,trailBehind(aim,{x:80,y:130})!)).toEqual({x:80,y:148});
  expect(trailGoal(aim,trailBehind(aim,{x:80,y:70})!)).toEqual({x:80,y:52});
  expect(trailGoal(aim,trailBehind(aim,{x:120,y:100})!)).toEqual({x:128,y:100});
  expect(aim).toEqual({x:80,y:100});
 });
 it("walks to the edge from its current position and caps a delayed frame",()=>{
  const from={x:320,y:100},edge={x:6,y:750};
  const step=advancePet(from,edge,2);
  expect(step.arrived).toBe(false);
  expect(Math.hypot(step.point.x-from.x,step.point.y-from.y)).toBeLessThan(49);
  expect(advancePet({x:6,y:747},edge,1/30)).toEqual({point:edge,arrived:true});
 });
 it("retargets mid-flight without resetting its origin",()=>{
  const p=advancePet({x:40,y:30},{x:300,y:30},1/30).point;
  const q=advancePet(p,{x:12,y:250},1/30).point;
  expect(Math.hypot(q.x-p.x,q.y-p.y)).toBeLessThan(19);
  expect(q.y).toBeGreaterThan(p.y);
 });
 it("maps quick, alternate, middle, and held clicks to distinct paw actions",()=>{
  expect(pawForPress(0,petHoldMs-1)).toBe("left");
  expect(pawForPress(2,10)).toBe("right");
  expect(pawForPress(1,10)).toBe("both");
  expect(pawForPress(0,petHoldMs)).toBe("both");
 });
});
