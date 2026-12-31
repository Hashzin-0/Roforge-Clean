import {describe,expect,it,vi} from "vitest";
import {createNewYearAudio} from "./new-year-audio";

describe("seasonal sound consent",()=>{
 it("does not preload, allocate or unlock on an ordinary gesture before permission",async()=>{
  const allowed=false;
  const context={state:"running",currentTime:0,close:vi.fn(async()=>{})};
  const makeContext=vi.fn(()=>context as unknown as AudioContext);
  const makeTrack=vi.fn(()=>{throw Error("must not load");});
  const makePlayer=vi.fn(()=>{throw Error("must not load");});
  const audio=createNewYearAudio({authorized:()=>allowed,createContext:makeContext,
   createCeremonyTrack:makeTrack,createInteractionPlayer:makePlayer,readVolume:()=>.7,
   visible:()=>true,gestureAllowed:e=>e.isTrusted,listen:false,idleDelayMs:0});
  const lease=audio.start("live");
  audio.update({nowMs:95000,targetMs:100000,runId:"live",lease});
  audio.prepareInteractions(lease);
  const gesture={isTrusted:true} as Event;
  expect(await audio.unlock(gesture)).toBe(false);
  expect(audio.interactionLaunch(gesture,0,0,.9,lease)).toBe(false);
  expect(audio.interactionBurst(0,0,lease)).toBe(false);
  expect(makeContext).not.toHaveBeenCalled();
  expect(makeTrack).not.toHaveBeenCalled();
  expect(makePlayer).not.toHaveBeenCalled();
  audio.dispose();
 });
 it("blocks previously unlocked sounds immediately after permission is revoked",async()=>{
  let allowed=true;
  const player={preload:vi.fn(),activate:vi.fn(),setVolume:vi.fn(),play:vi.fn(async()=>true),stop:vi.fn(),dispose:vi.fn()};
  const context={state:"running",currentTime:0,close:vi.fn(async()=>{})};
  const audio=createNewYearAudio({authorized:()=>allowed,createContext:()=>context as unknown as AudioContext,
   createCeremonyTrack:null,createInteractionPlayer:()=>player,readVolume:()=>.7,
   visible:()=>true,gestureAllowed:e=>e.isTrusted,listen:false,idleDelayMs:0});
  const lease=audio.start("live"),gesture={isTrusted:true} as Event;
  expect(await audio.unlock(gesture)).toBe(true);
  audio.prepareInteractions(lease);allowed=false;
  expect(await audio.unlock(gesture)).toBe(false);
  expect(audio.interactionLaunch(gesture,1,0,.9,lease)).toBe(false);
  expect(audio.interactionBurst(1,0,lease)).toBe(false);
  expect(player.play).not.toHaveBeenCalled();
  audio.dispose();
 });
});
