import {describe,it,expect} from "vitest";
import {normalizeVoiceDevPreferences} from "./dev-preferences";

describe("profile voice mode preferences",()=>{
 it("keeps feedback by ping available only in Dev modes",()=>{
  expect(normalizeVoiceDevPreferences("max",true)).toEqual({mode:"max",ping:true});
  expect(normalizeVoiceDevPreferences("normal",true)).toEqual({mode:"normal",ping:false});
  expect(normalizeVoiceDevPreferences("medium",false)).toEqual({mode:"medium",ping:false});
 });
 it("validates unexpected mode and ping values",()=>{
  expect(normalizeVoiceDevPreferences("unknown",true)).toEqual({mode:"normal",ping:false});
  expect(normalizeVoiceDevPreferences("medium","true")).toEqual({mode:"medium",ping:false});
 });
});
