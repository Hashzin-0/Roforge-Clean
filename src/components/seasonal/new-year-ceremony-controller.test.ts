import {describe,expect,it,vi} from "vitest";
import {createNewYearAudio} from "./new-year-audio";
import type {CeremonyTrack} from "./new-year-ceremony-track";

function fixture(){
 let wall=0,volume=.7,visible=true;
 const ctx={state:"suspended",get currentTime(){return wall/1000;},resume:vi.fn(async()=>{ctx.state="running";}),
  close:vi.fn(async()=>{ctx.state="closed";}),suspend:vi.fn(async()=>{ctx.state="suspended";})};
 const track:CeremonyTrack={prepare:vi.fn(async()=>true),activate:vi.fn(async()=>true),schedule:vi.fn(()=>true),
  setVolume:vi.fn(),stop:vi.fn(),dispose:vi.fn()};
 const synth={setVolume:vi.fn(),tick:vi.fn(),riser:vi.fn(()=>()=>{}),midnight:vi.fn(),scheduleMidnight:vi.fn(()=>()=>{}),
  firework:vi.fn(),stopAll:vi.fn(),dispose:vi.fn()};
 const audio=createNewYearAudio({authorized:()=>true,createContext:()=>ctx as unknown as AudioContext,createCeremonyTrack:()=>track,
  createSynth:()=>synth,readVolume:()=>volume,visible:()=>visible,now:()=>wall,gestureAllowed:e=>e.isTrusted,
  listen:false,ledger:new Set(),idleDelayMs:0});
 const lease=audio.start("live:100000");
 const update=(n:number,revision=0)=>{wall=n;audio.update({nowMs:n,targetMs:100000,runId:"live:100000",lease,clockRevision:revision});};
 return {audio,track,synth,lease,update,setVolume:(n:number)=>{volume=n;},setVisible:(v:boolean)=>{visible=v;audio.setVisible(v,lease);},
  gesture:{isTrusted:true} as Event};
}
describe("synchronized approved ceremony",()=>{
 it("preloads in advance, schedules T-10, and never duplicates the impact or bells",async()=>{
  const f=fixture();f.update(85000);
  expect(f.track.prepare).toHaveBeenCalledOnce();expect(f.track.schedule).not.toHaveBeenCalled();
  await f.audio.unlock(f.gesture);
  await vi.waitFor(()=>expect(f.track.schedule).toHaveBeenCalledWith(90,0,.7));
  f.update(90000);f.update(99000);f.update(100000);
  expect(f.track.schedule).toHaveBeenCalledOnce();
  expect(f.synth.midnight).not.toHaveBeenCalled();expect(f.synth.tick).not.toHaveBeenCalled();
  expect(f.audio.firework(103770,0,f.lease)).toBe(false);
  f.audio.dispose();
 });
 it("seeks into the mix after a late unlock instead of moving midnight",async()=>{
  const f=fixture();f.update(95000);await f.audio.unlock(f.gesture);
  await vi.waitFor(()=>expect(f.track.schedule).toHaveBeenCalledWith(95,5,.7));
  f.audio.dispose();
 });
 it("replaces the schedule on UTC correction and cancels on hide or mute",async()=>{
  const f=fixture();f.update(85000);await f.audio.unlock(f.gesture);
  await vi.waitFor(()=>expect(f.track.schedule).toHaveBeenCalledTimes(1));
  f.update(86000,1);
  await vi.waitFor(()=>expect(f.track.schedule).toHaveBeenCalledTimes(2));
  f.setVisible(false);expect(f.track.stop).toHaveBeenCalled();
  f.setVolume(0);f.update(87000,1);
  f.audio.stop(f.lease);expect(f.track.dispose).toHaveBeenCalled();f.audio.dispose();
 });
});
