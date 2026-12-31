import {describe,expect,it,vi} from "vitest";
import {createNewYearAudio,type NewYearAudioSynth} from "./new-year-audio";

function fixture(){
 let wall=98000,visible=true,authorized=true,volume=.7;
 const ctx={state:"running",currentTime:42,resume:vi.fn(async()=>{}),close:vi.fn(async()=>{})};
 const synth:NewYearAudioSynth={setVolume:vi.fn(),tick:vi.fn(),riser:vi.fn(()=>()=>{}),
  midnight:vi.fn(),bellOnly:vi.fn(),firework:vi.fn(),stopAll:vi.fn(),dispose:vi.fn()};
 const audio=createNewYearAudio({createContext:()=>ctx as unknown as AudioContext,createSynth:()=>synth,
  authorized:()=>authorized,readVolume:()=>volume,visible:()=>visible,now:()=>wall,
  gestureAllowed:()=>true,listen:false,idleDelayMs:0,createCeremonyTrack:null,ledger:new Set()});
 const lease=audio.start("live:100000");
 const update=(n:number)=>{wall=n;audio.update({nowMs:n,targetMs:100000,runId:"live:100000",lease,visible});};
 return {audio,synth,lease,update,setVisible:(v:boolean)=>{visible=v;audio.setVisible(v,lease);},
  setConsent:(v:boolean)=>{authorized=v;},setVolume:(v:number)=>{volume=v;}};
}
describe("closing chimes",()=>{
 it("plays only once at the closing cue, without reusing midnight or firework",async()=>{
  const f=fixture();f.update(98000);await f.audio.unlock({isTrusted:true} as Event);
  f.update(99000);f.update(100000);expect(f.audio.finalBell(f.lease)).toBe(false);
  f.update(123500);
  expect(f.audio.finalBell(f.lease+1)).toBe(false);
  expect(f.audio.finalBell(f.lease)).toBe(true);
  expect(f.audio.finalBell(f.lease)).toBe(false);
  expect(f.synth.bellOnly).toHaveBeenCalledOnce();
  expect(f.synth.midnight).toHaveBeenCalledOnce();
  expect(f.synth.firework).not.toHaveBeenCalled();f.audio.dispose();
 });
 it("does not catch up after visibility loss, consent revocation or mute",async()=>{
  for(const mute of ["hidden","consent","volume"]){
   const f=fixture();f.update(98000);await f.audio.unlock({isTrusted:true} as Event);
   f.update(99000);f.update(100000);
   if(mute==="hidden"){f.setVisible(false);f.setVisible(true);}
   if(mute==="consent"){f.setConsent(false);f.update(101000);f.setConsent(true);}
   if(mute==="volume"){f.setVolume(0);f.update(101000);f.setVolume(.7);}
   f.update(123500);expect(f.audio.finalBell(f.lease)).toBe(false);
   expect(f.synth.bellOnly).not.toHaveBeenCalled();f.audio.dispose();
  }
 });
});
