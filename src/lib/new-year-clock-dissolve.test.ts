import {describe,expect,it} from "vitest";
import {FINALE_CLOCK_LAYERS,clockDissolveProgress,clockGrainThreshold,clockGrainAlpha} from "./new-year-clock-dissolve";
import {farewellFrame,farewellText} from "./new-year-farewell";
import {FINALE_BELL,FINALE_END} from "./new-year-finale";
describe("celestial clock grain dissolve",()=>{
 it("holds the clock through the bell and leaves hands until last",()=>{
  for(const p of FINALE_CLOCK_LAYERS)expect(clockDissolveProgress(p,FINALE_BELL-1)).toBe(0);
  expect(clockDissolveProgress("plate",27500)).toBe(1);
  expect(clockDissolveProgress("second",27500)).toBeLessThan(1);
  for(const p of FINALE_CLOCK_LAYERS)expect(clockDissolveProgress(p,FINALE_END)).toBe(1);
 });
 it("uses stable, distinct spatial grains with monotonic alpha",()=>{
  const n=clockGrainThreshold("plate",38,91);
  expect(n).toBe(clockGrainThreshold("plate",38,91));
  expect(n).not.toBe(clockGrainThreshold("gear0",38,91));
  expect(clockGrainAlpha(n,0)).toBe(255);expect(clockGrainAlpha(n,1)).toBe(0);
  expect(clockGrainAlpha(n,.3)).toBeGreaterThanOrEqual(clockGrainAlpha(n,.7));
 });
});
describe("farewell glyphs",()=>{
 it("uses the year after the actual New Year and fades without motion",()=>{
  expect(farewellText(2027)).toBe("Até 2028");
  const text=farewellText(2027),early=farewellFrame(text,FINALE_BELL+100,false);
  expect(early.beam).toBeNull();
  expect(early.glyphs.every(g=>g.y===0&&g.scale===1&&g.blur===0&&g.opacity>0&&g.opacity<1)).toBe(true);
  expect(farewellFrame(text,27550,false).glyphs.every(g=>g.opacity>0&&g.opacity<1)).toBe(true);
 });
 it("pops on the bell, scrambles, then exits per glyph rather than snapping",()=>{
  const text="Até 2028";
  expect(farewellFrame(text,FINALE_BELL-1).visible).toBe(false);
  const start=farewellFrame(text,FINALE_BELL);
  expect(start.visible).toBe(true);expect(start.beam).toBe(0);
  const mid=farewellFrame(text,FINALE_BELL+400);
  expect(mid.glyphs.some(g=>g.opacity>0&&g.opacity<1)).toBe(true);
  const exit=farewellFrame(text,27550);
  expect(exit.exiting).toBe(true);expect(exit.glyphs.some(g=>g.blur>0)).toBe(true);
  expect(farewellFrame(text,FINALE_END).visible).toBe(false);
 });
});
