import {describe,expect,it} from "vitest";
import {clockPartGroup,finalePartScale,finaleHandAngle,finaleStage,FINALE_BELL,FINALE_SPIN,FINALE_HANDS_OUT,FINALE_END} from "./new-year-finale";
describe("New Year closing ceremony",()=>{
 it("shrinks independent named clock pieces in order, leaving hands last",()=>{
  expect(clockPartGroup("bezel_outer")).toBe("case");
  expect(clockPartGroup("gear_03_jewel")).toBe("movement");
  expect(clockPartGroup("hand_second")).toBe("hands");
  expect(finalePartScale("case",22000)).toBe(0);
  expect(finalePartScale("movement",22000)).toBeGreaterThan(0);
  expect(finalePartScale("hands",FINALE_HANDS_OUT-1)).toBe(1);
  expect(finalePartScale("hands",FINALE_END)).toBe(0);
 });
 it("turns the hands clockwise at least once and lands on twelve",()=>{
  const start=1.8;
  expect(finaleHandAngle(start,FINALE_SPIN)).toBe(start);
  const end=finaleHandAngle(start,FINALE_BELL);
  expect(end-start).toBeGreaterThanOrEqual(2*Math.PI);
  expect(end%(2*Math.PI)).toBe(0);
  expect(finaleStage(19299).covering).toBe(false);
  expect(finaleStage(19300).covering).toBe(true);
  expect(finaleStage(FINALE_BELL-1).greeting).toBe(false);
  expect(finaleStage(FINALE_BELL).greeting).toBe(true);
  expect(finaleStage(FINALE_END).ended).toBe(true);
  expect(finaleStage(FINALE_END).covering).toBe(false);
 });
});
