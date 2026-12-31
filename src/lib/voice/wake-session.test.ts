import {afterEach,describe,expect,it,vi} from "vitest";

afterEach(()=>{vi.unstubAllGlobals();vi.resetModules();});

describe("wake listening session",()=>{
 it("never arms from a previously stored microphone permission",async()=>{
  const events=new EventTarget(),data=new Map([["roforge.voice.wake-consent","yes"]]);
  vi.stubGlobal("window",events);
  vi.stubGlobal("localStorage",{getItem:(key:string)=>data.get(key)??null,
   setItem:(key:string,value:string)=>data.set(key,value),removeItem:(key:string)=>data.delete(key)});
  const voice=await import("./wake-word");
  expect(voice.hasWakeConsent()).toBe(true);
  expect(voice.isWakeSessionArmed()).toBe(false);
  const changed=vi.fn();events.addEventListener("roforge-wake-session",changed);
  voice.setWakeSessionArmed(true);
  expect(voice.isWakeSessionArmed()).toBe(true);
  expect(changed).toHaveBeenCalledTimes(1);
  voice.setWakeSessionArmed(true);
  expect(changed).toHaveBeenCalledTimes(1);
  vi.resetModules();
  const refreshed=await import("./wake-word");
  expect(refreshed.hasWakeConsent()).toBe(true);
  expect(refreshed.isWakeSessionArmed()).toBe(false);
 });
 it("stops the session when consent is revoked",async()=>{
  const events=new EventTarget();
  vi.stubGlobal("window",events);
  vi.stubGlobal("localStorage",{getItem:()=>null,setItem:()=>{},removeItem:()=>{}});
  const voice=await import("./wake-word");
  voice.setWakeSessionArmed(true);
  voice.saveWakeConsent(false);
  expect(voice.isWakeSessionArmed()).toBe(false);
 });
});
