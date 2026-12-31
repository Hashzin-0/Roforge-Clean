import {describe,expect,it,vi} from "vitest";
import {audioStartForDelay,createCeremonyTrack} from "./new-year-ceremony-track";

describe("sample-accurate ceremony scheduling",()=>{
 it("maps UTC delay to the audio output clock and seeks late starts",()=>{
  const ctx={currentTime:12,getOutputTimestamp:()=>({contextTime:11.94,performanceTime:1000})} as unknown as AudioContext;
  expect(audioStartForDelay(ctx,3,1010).at).toBeCloseTo(14.95);
  const late=audioStartForDelay(ctx,-.5,1010);
  expect(late.at).toBe(12);expect(late.late).toBeCloseTo(.55);
 });
 it("loads once and schedules at an absolute audio time with an offset",async()=>{
  const source={buffer:null,onended:null,connect:vi.fn(),disconnect:vi.fn(),start:vi.fn(),stop:vi.fn()};
  const gain={gain:{value:0,cancelScheduledValues:vi.fn(),setTargetAtTime:vi.fn()},connect:vi.fn(),disconnect:vi.fn()};
  const ctx={state:"running",currentTime:5,destination:{},decodeAudioData:vi.fn(async()=>({duration:29})),
   createBufferSource:()=>source,createGain:()=>gain} as unknown as AudioContext;
  const fetcher=vi.fn(async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)}) as Response);
  const track=createCeremonyTrack(fetcher as typeof fetch);
  expect(await track.prepare()).toBe(true);expect(await track.activate(ctx)).toBe(true);
  expect(track.schedule(8,0,.7)).toBe(true);expect(source.start).toHaveBeenCalledWith(8,0);
  expect(track.schedule(5,4,.7)).toBe(true);expect(source.start).toHaveBeenLastCalledWith(5,4);
  expect(fetcher).toHaveBeenCalledTimes(1);
  track.dispose();expect(source.stop).toHaveBeenCalled();expect(track.schedule(8,0,.7)).toBe(false);
 });
});
