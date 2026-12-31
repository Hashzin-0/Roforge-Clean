import {describe,expect,it} from "vitest";
import {localClockFace,localYearRoll,waveDelayAfterYearRoll,YEAR_ROLL_MS,yearRollProgress,greetingGlyphs,greetingSequence,GREETING_ANIMATION_MS} from "./header-clock";

describe("local clock and New Year sequence",()=>{
 it("ticks once per second in the visitor's timezone",()=>{
  const t=Date.parse("2026-12-31T23:59:59.000Z");
  expect(localClockFace(t,"America/Sao_Paulo").time).toBe("20:59:59");
  expect(localClockFace(t+999,"America/Sao_Paulo").angles.second).toBe(354);
  expect(localClockFace(t+1000,"America/Sao_Paulo").angles.second).toBe(0);
  expect(localClockFace(t,"Asia/Kathmandu").time).toBe("05:44:59");
 });
 it("keeps 2026 until local midnight and rolls only the last digit on the bell",()=>{
  const midnight=Date.parse("2027-01-01T03:00:00.000Z"),zone="America/Sao_Paulo";
  expect(localClockFace(midnight-1,zone).year).toBe(2026);
  expect(localYearRoll(midnight-1,zone)).toBeNull();
  expect(localYearRoll(midnight,zone)).toEqual({from:2026,to:2027,elapsed:0});
  expect(localClockFace(midnight,zone).year).toBe(2027);
  expect(localYearRoll(midnight+YEAR_ROLL_MS,zone)).toBeNull();
  expect(localYearRoll(midnight,"UTC")).toBeNull();
 });
 it("launches the wave only after the year has finished rolling",()=>{
  expect(waveDelayAfterYearRoll(0)).toBe(YEAR_ROLL_MS);
  expect(waveDelayAfterYearRoll(350)).toBe(350);
  expect(waveDelayAfterYearRoll(900)).toBe(0);
  expect(yearRollProgress(350)).toBe(.5);
 });
 it("reveals each message, wipes left to right, and settles the final letters",()=>{
  expect(greetingSequence(0).text).toBe("Feliz Ano Novo");
  expect(greetingSequence(2800)).toMatchObject({text:"Feliz Ano Novo",beam:true});
  expect(greetingSequence(2800).wipe).toBeCloseTo(100/350);
  expect(greetingSequence(3050).text).toBe("Muitas felicidades");
  expect(greetingSequence(5900).beam).toBe(true);
  expect(greetingSequence(6100).text).toBe("Boas festas e um ótimo ano");
  expect(greetingSequence(8950).beam).toBe(true);
  const last=greetingSequence(9150+GREETING_ANIMATION_MS,true,2031);
  expect(last.text).toBe("Obrigado por levar o Roforge para o seu 2031");
  expect(greetingGlyphs(GREETING_ANIMATION_MS,true,last.text).map(g=>g.char).join("")).toBe(last.text);
  expect(greetingSequence(2800,false)).toMatchObject({text:"Feliz Ano Novo",beam:false});
 });
});
