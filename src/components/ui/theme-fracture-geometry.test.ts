import {describe,expect,it} from "vitest";
import {fractureBounds,fractureClip,fractureEdge} from "./theme-fracture-geometry";

describe("fracture theme geometry",()=>{
 it("starts at the physical pull point and clamps it to the visible surface",()=>{
  expect(fractureBounds({x:351,y:103},390,844).origin).toEqual({x:351,y:103});
  expect(fractureBounds({x:900,y:-4},390,844).origin).toEqual({x:390,y:0});
  expect(fractureClip({x:351,y:103},0)).toContain("351.0px 103.0px");
 });
 it("extends beyond the farthest viewport corner at the end of either theme",()=>{
  for(const [width,height] of [[320,768],[1920,1080],[2560,1440]]){
   const {origin,radius}=fractureBounds({x:width-20,y:100},width,height);
   expect(radius).toBeGreaterThan(Math.hypot(origin.x,height-origin.y)+45);
   expect(fractureClip(origin,1).split(",")).toHaveLength(32);
   expect(fractureClip(origin,radius).split(",")).toHaveLength(32);
   expect(fractureEdge(origin,radius*.6,18)).toMatch(/^polygon\(evenodd,/);
  }
 });
});
