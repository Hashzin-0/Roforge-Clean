import {describe,expect,it} from "vitest";
import {isNewYearAudioPromptDate,parseSeasonalAudioConsent} from "./seasonal-audio-consent";

describe("seasonal audio permission",()=>{
 it("only accepts explicit saved choices; terms and volume are not permission",()=>{
  for(const value of [null,undefined,true,false,"true","accepted","",{}])expect(parseSeasonalAudioConsent(value)).toBe("unset");
  expect(parseSeasonalAudioConsent("allowed")).toBe("allowed");
  expect(parseSeasonalAudioConsent("denied")).toBe("denied");
 });
 it("offers only on the local New Year dates",()=>{
  for(const date of ["2026-12-31","2027-01-01","2030-12-31"])expect(isNewYearAudioPromptDate(date)).toBe(true);
  for(const date of ["","2026-12-30","2027-01-02","2026-12-25","2027-06-01"])expect(isNewYearAudioPromptDate(date)).toBe(false);
 });
});
