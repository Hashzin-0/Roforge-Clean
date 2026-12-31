import {describe,expect,it,vi} from "vitest";
import {createNewYearAudio} from "./new-year-audio";
import type {FireworkSamplePlayer} from "./new-year-firework-samples";

function fixture(){
 let volume=.7,visible=true,nowMs=0;
 const player:FireworkSamplePlayer={preload:vi.fn(),activate:vi.fn(),setVolume:vi.fn(),play:vi.fn(async()=>true),stop:vi.fn(),dispose:vi.fn()};
 const ctx={state:"suspended",currentTime:0,resume:vi.fn(async()=>{ctx.state="running";}),close:vi.fn(async()=>{ctx.state="closed";})};
 const makeContext=vi.fn(()=>ctx as unknown as AudioContext),makePlayer=vi.fn(()=>player);
 const audio=createNewYearAudio({authorized:()=>true,createContext:makeContext,createInteractionPlayer:makePlayer,
  readVolume:()=>volume,visible:()=>visible,now:()=>nowMs,gestureAllowed:e=>e.isTrusted,listen:false,idleDelayMs:0});
 const event=(trusted=true)=>({isTrusted:trusted}) as Event;
 return {audio,player,ctx,makeContext,makePlayer,event,setTime:(v:number)=>{nowMs=v;},setVolume:(v:number)=>{volume=v;},setVisible:(v:boolean)=>{visible=v;audio.setVisible(v);}};
}
describe("cursor firework audio ownership",()=>{
 it("uses the selected local samples outside the midnight window, only after a trusted gesture",async()=>{
  const f=fixture(),lease=f.audio.start("live:1");
  f.audio.update({nowMs:1000,targetMs:100000,runId:"live:1",lease});
  f.audio.prepareInteractions(lease);
  expect(f.player.preload).toHaveBeenCalledOnce();expect(f.makeContext).not.toHaveBeenCalled();
  expect(f.audio.interactionLaunch(f.event(false),0,0,.9,lease)).toBe(false);
  expect(f.audio.interactionLaunch(f.event(),2,-.4,.9,lease)).toBe(true);
  await vi.waitFor(()=>expect(f.player.play).toHaveBeenCalledWith("launch",2,-.4,.9));
  expect(f.audio.interactionBurst(3,.5,lease)).toBe(true);
  expect(f.player.play).toHaveBeenCalledWith("burst",3,.5);
  f.audio.dispose();
 });
 it("subtracts unlock delay from the launch without shortening the burst tail",async()=>{
  const f=fixture(),lease=f.audio.start("delayed");
  expect(f.audio.interactionLaunch(f.event(),2,-.4,.9,lease)).toBe(true);
  f.setTime(75);
  await vi.waitFor(()=>expect(f.player.play).toHaveBeenCalledTimes(1));
  const call=vi.mocked(f.player.play).mock.calls[0];
  expect(call.slice(0,3)).toEqual(["launch",2,-.4]);
  expect(call[3]).toBeCloseTo(.825,8);
  expect(f.audio.interactionBurst(3,.5,lease)).toBe(true);
  expect(f.player.play).toHaveBeenLastCalledWith("burst",3,.5);
  f.audio.dispose();
 });
 it("does not fetch or play when muted, hidden or owned by a stale scene",async()=>{
  const f=fixture();f.setVolume(0);
  const old=f.audio.start("live");f.audio.prepareInteractions(old);
  expect(f.makePlayer).not.toHaveBeenCalled();
  expect(f.audio.interactionLaunch(f.event(),0,0,.9,old)).toBe(false);
  f.setVolume(.7);const current=f.audio.start("preview");
  f.audio.prepareInteractions(old);expect(f.makePlayer).not.toHaveBeenCalled();
  f.audio.prepareInteractions(current);f.setVisible(false);
  expect(f.audio.interactionLaunch(f.event(),0,0,.9,current)).toBe(false);
  expect(f.audio.interactionBurst(0,0,current)).toBe(false);
  f.audio.stop(current);expect(f.player.dispose).toHaveBeenCalled();f.audio.dispose();
 });
});
