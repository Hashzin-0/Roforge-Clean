import {describe,it,expect} from "vitest";
import {sealContour} from "./contour-geometry";

describe("sealContour",()=>{
 it("moves the recess when the seal moves or grows",()=>{
  const a=sealContour(320,220,{left:190,right:285,bottom:24});
  const b=sealContour(320,220,{left:120,right:285,bottom:24});
  expect(a).not.toBe(b);
  expect(a).toContain("31");
 });
 it("uses a closed mitered outline without a seal",()=>{
  const path=sealContour(320,220);
  expect(path.startsWith("M ")).toBe(true);
  expect(path.endsWith(" Z")).toBe(true);
 });
 it("handles an invalid seal range without producing invalid coordinates",()=>{
  expect(sealContour(320,220,{left:310,right:300,bottom:24})).not.toMatch(/NaN|Infinity/);
 });
});
