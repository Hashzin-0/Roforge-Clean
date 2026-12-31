import {describe,expect,it} from "vitest";
import {catalogSlotIntersects} from "./catalog-slot-visibility";
const rect=(left:number,top:number,width:number,height:number)=>({left,top,right:left+width,bottom:top+height,width,height});
describe("catalog slot viewport clipping",()=>{
 const viewport=rect(0,0,390,844),rail=rect(12,240,366,310);
 it("immediately reveals the visible and partially visible cards",()=>{
  expect(catalogSlotIntersects(rect(12,240,300,310),viewport,rail)).toBe(true);
  expect(catalogSlotIntersects(rect(324,240,300,310),viewport,rail)).toBe(true);
 });
 it("keeps non-intersecting slots lazy, even inside the screen but outside the rail",()=>{
  expect(catalogSlotIntersects(rect(378,240,300,310),viewport,rail)).toBe(false);
  expect(catalogSlotIntersects(rect(-300,240,300,310),viewport,rail)).toBe(false);
  expect(catalogSlotIntersects(rect(12,844,300,310),viewport)).toBe(false);
  expect(catalogSlotIntersects(rect(12,240,0,310),viewport,rail)).toBe(false);
 });
});
