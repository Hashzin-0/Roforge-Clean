import {describe,expect,it} from "vitest";
import {bevelPath} from "./beveled-tab-stroke";

describe("one measured contour stays fixed under interaction",()=>{
 it("preserves the intended chamfer per download segment",()=>{
  for(const inset of [.65,4]){
   const start=bevelPath(112,42,10,inset,"start");
   const end=bevelPath(64,42,10,inset,"end");
   expect(start).toMatch(/^M [\d.]+ [\d.]+ H [\d.]+ V [\d.]+ H [\d.]+ V [\d.]+ Z$/);
   expect(end).toMatch(/^M [\d.]+ [\d.]+ H [\d.]+ V [\d.]+ L [\d.]+ [\d.]+ H [\d.]+ V [\d.]+ Z$/);
   expect(start.split(" ").slice(1,3)[0]).not.toBe(String(inset));
   expect(end.split(" ").slice(1,3)).toEqual([String(inset),String(inset)]);
  }
 });
 it("retains four beveled corners on detail tabs",()=>{
  const tab=bevelPath(120,40,12,4);
  expect([...tab.matchAll(/ L /g)]).toHaveLength(3);
  expect(tab.endsWith(" Z")).toBe(true);
  expect(bevelPath(10,10,12,4)).toBe("");
 });
});
