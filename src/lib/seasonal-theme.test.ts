import {describe,expect,it} from "vitest";
import {defaultSeasonalPreferences as defaults,dismissAutomaticSeason,nextLocalMidnight,parseSeasonalPreferences,resolveSeasonalTheme,seasonalOccurrence} from "./seasonal-theme";
const date=(year:number,month:number,day:number,hour=12)=>new Date(year,month-1,day,hour);
describe("seasonal themes",()=>{
 it("activates only on the two local dates for each holiday",()=>{
  for(const d of [24,25])expect(seasonalOccurrence(date(2026,12,d))).toEqual({theme:"christmas",year:2026});
  expect(seasonalOccurrence(date(2026,12,31))).toEqual({theme:"newYear",year:2027});
  expect(seasonalOccurrence(date(2027,1,1))).toEqual({theme:"newYear",year:2027});
  for(const [y,m,d] of [[2026,12,23],[2026,12,26],[2026,12,30],[2027,1,2]])expect(seasonalOccurrence(date(y,m,d))).toBeNull();
 });
 it("dismisses an occurrence across midnight but not the next year",()=>{
  const state=resolveSeasonalTheme(defaults,date(2026,12,31));
  expect(state.source).toBe("automatic");
  const dismissed=dismissAutomaticSeason(state);
  expect(resolveSeasonalTheme(dismissed,date(2027,1,1)).active).toBeNull();
  expect(resolveSeasonalTheme(dismissed,date(2027,12,31)).active).toBe("newYear");
 });
 it("manual themes override dates and never expose automatic dismissal",()=>{
  const manual={...defaults,selection:"christmas" as const};
  const state=resolveSeasonalTheme(manual,date(2027,7,1));
  expect(state).toMatchObject({active:"christmas",source:"manual",occurrence:null});
  expect(dismissAutomaticSeason(state)).toBe(manual);
  expect(resolveSeasonalTheme({...defaults,automatic:false},date(2026,12,24)).active).toBeNull();
  expect(resolveSeasonalTheme({...defaults,selection:"off"},date(2026,12,24)).active).toBeNull();
  expect(resolveSeasonalTheme({...manual,automatic:false},date(2026,12,24)).source).toBe("manual");
 });
 it("validates stored input and schedules local midnight",()=>{
  expect(parseSeasonalPreferences("broken")).toEqual(defaults);
  expect(parseSeasonalPreferences({version:1,automatic:false,selection:"bad",dismissed:{christmas:"2026",newYear:2027}}))
   .toEqual({...defaults,automatic:false,dismissed:{newYear:2027}});
  expect(nextLocalMidnight(date(2026,12,31,23))).toBe(date(2027,1,1,0).getTime());
 });
});
