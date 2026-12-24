import {describe,it,expect} from "vitest";
import {blocked,type RestrictedState} from "./security-access";
const base:RestrictedState={warnings:0,banned_until:null,permanently_banned:false,frozen_case_id:null,frozen_since:null};
describe("account restrictions",()=>{
 it("does not block ordinary users",()=>expect(blocked(base)).toBe(false));
 it("blocks during six hours but expires automatically",()=>{
  expect(blocked({...base,warnings:1,banned_until:"2026-12-13T06:00:00Z"},Date.parse("2026-12-13T01:00:00Z"))).toBe(true);
  expect(blocked({...base,warnings:1,banned_until:"2026-12-13T06:00:00Z"},Date.parse("2026-12-13T07:00:00Z"))).toBe(false);
 });
 it("blocks permanently and during a malware lock",()=>{
  expect(blocked({...base,permanently_banned:true})).toBe(true);
  expect(blocked({...base,frozen_case_id:"11111111-1111-4111-8111-111111111111"})).toBe(false);
  expect(blocked({...base,malware_lock_case_id:"11111111-1111-4111-8111-111111111111"})).toBe(true);
 });
});
