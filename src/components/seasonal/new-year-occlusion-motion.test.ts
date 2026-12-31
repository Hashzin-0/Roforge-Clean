import {describe,expect,it} from "vitest";
import {translateOcclusion} from "./new-year-occlusion-motion";
describe("native scroll mask",()=>{
 it("translates document surfaces, retains fixed ones and remeasures sticky ones",()=>{
  const boxes=[
   {x:12,y:300,attachment:"document" as const},
   {x:20,y:16,attachment:"fixed" as const},
   {x:30,y:120,attachment:"sticky" as const}
  ];
  expect(translateOcclusion(boxes,4,80)).toEqual([
   {x:8,y:220,attachment:"document"},{x:20,y:16,attachment:"fixed"}
  ]);
  expect(boxes[0].y).toBe(300);
 });
});
