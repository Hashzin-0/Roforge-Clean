import {describe,it,expect,vi} from "vitest";
import {createNewYearAudio,createNewYearAudioSynth,type NewYearAudioSynth} from "./new-year-audio";

const gesture=(trusted=true)=>({isTrusted:trusted}) as Event;
const target=100000;
function fixture(ledger=new Set<string>(),idleDelayMs=0){
 let volume=.7,visible=true,wall=0;
 const ctx={
  state:"suspended",
  get currentTime(){return wall/1000;},
  resume:vi.fn(async()=>{ctx.state="running";}),
  suspend:vi.fn(async()=>{ctx.state="suspended";}),
  close:vi.fn(async()=>{ctx.state="closed";})
 };
 const cancel=vi.fn();
 const synth:NewYearAudioSynth={
  setVolume:vi.fn(),tick:vi.fn(),riser:vi.fn(()=>cancel),midnight:vi.fn(),
  firework:vi.fn(),stopAll:vi.fn(),dispose:vi.fn(),
 };
 const makeContext=vi.fn(()=>ctx as unknown as AudioContext),makeSynth=vi.fn(()=>synth);
 const audio=createNewYearAudio({authorized:()=>true,createContext:makeContext,createSynth:makeSynth,readVolume:()=>volume,
  visible:()=>visible,now:()=>wall,gestureAllowed:e=>e.isTrusted,listen:false,ledger,idleDelayMs});
 const setVolume=(n:number)=>{volume=n;};
 const setVisible=(v:boolean)=>{visible=v;audio.setVisible(v);};
 const update=(nowMs:number,runId="live:100000",lease?:number,at=target)=>{
  wall=nowMs;audio.update({nowMs,targetMs:at,runId,lease,visible});
 };
 return {audio,ctx,synth,makeContext,makeSynth,cancel,setVolume,setVisible,update,setWall:(n:number)=>{wall=n;}};
}

describe("new-year audio timeline and gesture gating",()=>{
 it("never creates AudioContext or sound nodes during loading, an untrusted event or zero volume",async()=>{
  const f=fixture();f.update(89000);f.update(90000);f.update(91000);
  expect(f.makeContext).not.toHaveBeenCalled();expect(f.makeSynth).not.toHaveBeenCalled();
  expect(await f.audio.unlock(gesture(false))).toBe(false);
  f.setVolume(0);expect(await f.audio.unlock(gesture())).toBe(false);
  expect(f.makeContext).not.toHaveBeenCalled();expect(f.makeSynth).not.toHaveBeenCalled();
  f.setVolume(.7);f.setVisible(false);
  expect(await f.audio.unlock(gesture())).toBe(false);expect(f.makeContext).not.toHaveBeenCalled();
 });
 it("is silent before the last ten seconds and intensifies tick, echo, counter and one riser only within them",async()=>{
  const f=fixture();f.update(86000);expect(await f.audio.unlock(gesture())).toBe(true);
  f.update(87000);f.update(89000); // Gap: do not replay the missing tick.
  f.update(90000);f.update(91000);f.update(95000);f.update(96000);f.update(99000);
  // Single foreground seconds only. The jumped 4s and 3s cannot create a backlog.
  expect(f.synth.tick).toHaveBeenCalledTimes(3);
  expect(f.synth.tick).toHaveBeenNthCalledWith(1,90,0,true);
  expect(f.synth.tick).toHaveBeenNthCalledWith(2,91,expect.closeTo(.1),true);
  expect(f.synth.tick).toHaveBeenNthCalledWith(3,96,expect.closeTo(.6),true);
  expect(f.synth.riser).toHaveBeenCalledTimes(1);
  expect(f.synth.riser).toHaveBeenCalledWith(90,10,0);
  expect(f.makeContext).toHaveBeenCalledTimes(1);
  expect(f.makeSynth).toHaveBeenCalledWith(f.ctx,.7);
 });
 it("starts a shortened riser on trusted late unlock without replaying prior seconds",async()=>{
  const f=fixture();
  f.update(95000);f.setWall(95500);
  expect(await f.audio.unlock(gesture())).toBe(true);
  expect(f.synth.tick).not.toHaveBeenCalled();
  expect(f.synth.riser).toHaveBeenCalledTimes(1);
  expect(f.synth.riser).toHaveBeenCalledWith(95.5,4.5,expect.closeTo(.55));
 });
 it("rings exactly once on midnight and sounds only the actual bounded visual bursts",async()=>{
  const f=fixture();f.update(98000);await f.audio.unlock(gesture());f.update(99000);f.update(100000);
  expect(f.synth.midnight).toHaveBeenCalledTimes(1);
  expect(f.synth.midnight).toHaveBeenCalledWith(100);
  expect(f.cancel).toHaveBeenCalledTimes(1);
  expect(f.audio.midnight()).toBe(true);f.update(100010);
  expect(f.synth.midnight).toHaveBeenCalledTimes(1);
  expect(f.audio.firework(100010,-.5)).toBe(true);
  expect(f.audio.firework(100010,.5)).toBe(true);
  expect(f.audio.firework(100010,0)).toBe(false);
  f.setWall(100600);expect(f.audio.firework(100600)).toBe(true);
  expect(f.synth.firework).toHaveBeenCalledTimes(3);
  expect(f.audio.firework(119001)).toBe(false);
  f.update(119001);expect(f.audio.midnight()).toBe(false);
 });
 it("does not catch up when hidden, paused, or opening after midnight",async()=>{
  const f=fixture();f.update(98000);await f.audio.unlock(gesture());
  f.setVisible(false);f.update(100000);f.setVisible(true);f.update(101000);
  expect(f.synth.midnight).not.toHaveBeenCalled();
  expect(f.audio.midnight()).toBe(false);expect(f.audio.firework()).toBe(false);
  expect(f.synth.stopAll).toHaveBeenCalled();
  const later=fixture();later.update(102000);await later.audio.unlock(gesture());later.update(103000);
  expect(later.synth.midnight).not.toHaveBeenCalled();expect(later.audio.firework()).toBe(false);
  const skipped=fixture();skipped.update(95000);await skipped.audio.unlock(gesture());skipped.update(100010);
  expect(skipped.synth.midnight).not.toHaveBeenCalled();expect(skipped.audio.midnight()).toBe(false);
 });
 it("consumes duplicate timestamps and backward jumps without re-triggering a second",async()=>{
  const f=fixture();f.update(88000);await f.audio.unlock(gesture());f.update(89000);
  f.update(89001);f.update(89001);f.update(87000);f.update(89050);
  expect(f.synth.tick).not.toHaveBeenCalled();
  f.update(90000);expect(f.synth.tick).toHaveBeenCalledTimes(1);
 });
 it("stops future voices when volume goes to zero, not allowing late celebration on unmute",async()=>{
  const f=fixture();f.update(98000);await f.audio.unlock(gesture());f.update(99000);f.update(100000);
  expect(f.audio.firework(100000)).toBe(true);
  f.setVolume(0);f.update(100100);
  expect(f.synth.stopAll).toHaveBeenCalled();
  expect(f.audio.firework(100200)).toBe(false);
  f.setVolume(.9);f.update(100500);
  expect(f.audio.firework(100600)).toBe(false);
  expect(f.synth.midnight).toHaveBeenCalledTimes(1);
  expect(f.synth.firework).toHaveBeenCalledTimes(1);
 });
 it("preserves gesture unlock across lease remounts; stale live updates/cleanup cannot stop preview",async()=>{
  const f=fixture();const live=f.audio.start("live:100000");
  f.update(99000,"live:100000",live);await f.audio.unlock(gesture());
  const preview=f.audio.start("preview:1");
  f.update(95000,"preview:1",preview);const before=vi.mocked(f.synth.stopAll).mock.calls.length;
  f.audio.stop(live);f.audio.setVisible(false,live);f.update(100000,"live:100000",live);
  expect(f.synth.stopAll).toHaveBeenCalledTimes(before);
  f.update(96000,"preview:1",preview);f.update(97000,"preview:1",preview);f.update(98000,"preview:1",preview);f.update(99000,"preview:1",preview);f.update(100000,"preview:1",preview);
  expect(f.synth.midnight).toHaveBeenCalledTimes(1);
  f.audio.stop(preview);const next=f.audio.start("live:100000");f.update(99000,"live:100000",next);
  expect(f.makeContext).toHaveBeenCalledTimes(1);expect(f.ctx.close).not.toHaveBeenCalled();
  f.audio.dispose();expect(f.ctx.close).toHaveBeenCalledTimes(1);expect(f.synth.dispose).toHaveBeenCalledTimes(1);
 });
 it("suspends an idle already-unlocked context, cancels stale idle timers on a new lease, and resumes only inside the countdown",async()=>{
  vi.useFakeTimers();
  try{
   const f=fixture(new Set<string>(),30000),live=f.audio.start("live:100000");
   f.update(50000,"live:100000",live);await f.audio.unlock(gesture());
   expect(f.makeSynth).not.toHaveBeenCalled();
   await vi.advanceTimersByTimeAsync(30000);
   expect(f.ctx.suspend).toHaveBeenCalledTimes(1);
   f.update(90000,"live:100000",live);
   await Promise.resolve();await Promise.resolve();await Promise.resolve();
   expect(f.ctx.resume).toHaveBeenCalledTimes(2);
   expect(f.synth.riser).toHaveBeenCalledTimes(1);
   f.audio.stop(live);
   const preview=f.audio.start("preview:idle");
   f.update(95000,"preview:idle",preview);
   await vi.advanceTimersByTimeAsync(30000);
   expect(f.ctx.suspend).toHaveBeenCalledTimes(1);
   f.audio.stop(preview);await vi.advanceTimersByTimeAsync(30000);
   expect(f.ctx.suspend).toHaveBeenCalledTimes(2);
   f.audio.dispose();expect(f.ctx.close).toHaveBeenCalledTimes(1);
  }finally{vi.useRealTimers();}
 });
 it("remembers the same real or preview midnight across new controllers, yet allows a newly requested preview ID",async()=>{
  const ledger=new Set<string>(),a=fixture(ledger);
  a.update(99000,"preview:one");await a.audio.unlock(gesture());a.update(100000,"preview:one");
  expect(a.synth.midnight).toHaveBeenCalledTimes(1);a.audio.dispose();
  const b=fixture(ledger);b.update(99000,"preview:one");await b.audio.unlock(gesture());b.update(100000,"preview:one");
  expect(b.synth.midnight).not.toHaveBeenCalled();
  b.update(99000,"preview:two");b.update(100000,"preview:two");
  expect(b.synth.midnight).toHaveBeenCalledTimes(1);
 });
});

function webAudioMock(){
 const nodes:{disconnect:ReturnType<typeof vi.fn>}[]=[],sources:{start:ReturnType<typeof vi.fn>;stop:ReturnType<typeof vi.fn>;frequency:ReturnType<typeof param>;buffer:AudioBuffer|null;type:string}[]=[];
 function param(){return {value:0,setValueAtTime:vi.fn(),linearRampToValueAtTime:vi.fn(),exponentialRampToValueAtTime:vi.fn(),
  cancelScheduledValues:vi.fn(),setTargetAtTime:vi.fn()};}
 function node(){
  const n={connect:vi.fn(),disconnect:vi.fn(),gain:param(),frequency:param(),Q:param(),delayTime:param(),pan:param(),
   threshold:param(),knee:param(),ratio:param(),attack:param(),release:param(),type:""};
  nodes.push(n);return n;
 }
 function source(){
  const n={...node(),start:vi.fn(),stop:vi.fn(),playbackRate:param(),loop:false,buffer:null as AudioBuffer|null,onended:null as (()=>void)|null};
  sources.push(n);return n;
 }
 const renderedBuffers:Float32Array[]=[];
 const context={sampleRate:48000,currentTime:0,destination:{},createGain:vi.fn(node),createOscillator:vi.fn(source),
  createBufferSource:vi.fn(source),createBiquadFilter:vi.fn(node),createDelay:vi.fn(node),createDynamicsCompressor:vi.fn(node),
  createStereoPanner:vi.fn(node),createBuffer:vi.fn((_channels:number,length:number)=>{
   const samples=new Float32Array(length);renderedBuffers.push(samples);return {getChannelData:()=>samples};
  })};
 return {context:context as unknown as BaseAudioContext,nodes,sources,renderedBuffers,createBuffer:context.createBuffer};
}
describe("procedural synthesis resources",()=>{
 it("zero volume performs no node or buffer allocation and muted calls cannot allocate later",()=>{
  const m=webAudioMock(),audio=createNewYearAudioSynth(m.context,0);
  audio.tick(0,1,true);audio.riser(0,8,.2)();audio.midnight(1);audio.firework(2,16);
  expect(m.nodes).toHaveLength(0);expect(m.createBuffer).not.toHaveBeenCalled();
  audio.setVolume(.7);audio.tick(0,.5,true);expect(m.nodes.length).toBeGreaterThan(0);
  const count=m.nodes.length;audio.setVolume(0);audio.midnight(1);audio.firework(1,16);
  expect(m.nodes).toHaveLength(count);
 });
 it("shares one noise buffer and one precomputed bell, bounds sources and disconnects everything on cleanup",()=>{
  const m=webAudioMock(),audio=createNewYearAudioSynth(m.context,.7);
  audio.tick(0,.2,true);audio.riser(0,9,.1);audio.midnight(9);audio.firework(9,91,-.5);audio.firework(9,92,.5);
  expect(m.createBuffer).toHaveBeenCalledTimes(2);
  expect(m.sources.length).toBeGreaterThan(20);
  expect(m.sources.length).toBeLessThanOrEqual(64);
  expect(m.sources.every(s=>s.start.mock.calls.length===1&&s.stop.mock.calls.length>=1)).toBe(true);
  audio.stopAll();
  expect(m.nodes.every(n=>n.disconnect.mock.calls.length>=1)).toBe(true);
  const n=m.nodes.length;audio.dispose();audio.tick(10,1,true);
  expect(m.nodes).toHaveLength(n);
 });
 it("schedules four tonal glides that rise in pitch and reuses a real, finite, deterministic modal bell",()=>{
  const m=webAudioMock(),audio=createNewYearAudioSynth(m.context,.8);
  const cancel=audio.riser(0,10,0);
  const glides=m.sources.filter(src=>src.frequency.exponentialRampToValueAtTime.mock.calls.length);
  expect(glides).toHaveLength(4);
  for(const glide of glides){
   const start=glide.frequency.setValueAtTime.mock.calls[0]?.[0] as number;
   const end=glide.frequency.exponentialRampToValueAtTime.mock.calls[0]?.[0] as number;
   expect(end/start).toBeCloseTo(7.9);expect(end).toBeGreaterThan(start);
  }
  expect(m.renderedBuffers).toHaveLength(2);
  const bell=m.renderedBuffers[1];
  expect(bell.length).toBeGreaterThan(160000);
  expect(bell.every(Number.isFinite)).toBe(true);
  expect(Math.max(...bell.subarray(0,16384))).toBeGreaterThan(.5);
  expect(bell[0]).toBe(0);expect(Math.abs(bell.at(-1)??1)).toBeLessThan(1e-6);
  cancel();audio.midnight(10);
  expect(m.createBuffer).toHaveBeenCalledTimes(2);
  const strikes=m.sources.filter(src=>src.start.mock.calls.some(args=>[10,10.96,12.04].some(t=>Math.abs(Number(args[0])-t)<1e-6))&&src.buffer);
  expect(strikes.length).toBeGreaterThanOrEqual(3);
  const again=webAudioMock();createNewYearAudioSynth(again.context,.9).riser(0,10,0);
  expect(again.renderedBuffers[1]).toEqual(bell);
 });
 it("keeps a centered audible impact body separate from closing bells",()=>{
  const m=webAudioMock(),audio=createNewYearAudioSynth(m.context,.7);
  const cancel=audio.scheduleMidnight?.(10);
  // ring() sets frequency.value on the oscillator; the upper body is
  // deliberately independent of the original low fundamental.
  const body=m.sources.filter(s=>s.frequency.value>=260&&s.frequency.value<=530);
  expect(body.map(s=>s.frequency.value).sort((a,b)=>a-b)).toEqual([264,397,529]);
  expect(body.every(s=>Number(s.start.mock.calls[0]?.[0])>=10)).toBe(true);
  cancel?.();audio.dispose();
  const closing=webAudioMock(),bell=createNewYearAudioSynth(closing.context,.7);
  bell.bellOnly?.(30);
  expect(closing.sources.every(s=>s.frequency.value===0)).toBe(true);
  bell.dispose();
 });
 it("adds independent explosive pressure, boom and crackling stages with bounded source count",()=>{
  const m=webAudioMock(),audio=createNewYearAudioSynth(m.context,.7);
  audio.firework(10,1123,-.6);
  expect(m.sources).toHaveLength(6);
  const glide=m.sources.find(src=>src.frequency.exponentialRampToValueAtTime.mock.calls.length);
  expect(glide).toBeDefined();
  const start=glide?.frequency.setValueAtTime.mock.calls[0]?.[0] as number;
  const end=glide?.frequency.exponentialRampToValueAtTime.mock.calls[0]?.[0] as number;
  expect(end).toBeLessThan(start);
  expect(m.sources.some(src=>Number(src.stop.mock.calls[0]?.[0])>11.4)).toBe(true);
  expect(m.createBuffer).toHaveBeenCalledTimes(1);
 });

});
