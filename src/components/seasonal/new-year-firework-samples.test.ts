import {describe,expect,it,vi} from "vitest";
import {createFireworkSamplePlayer} from "./new-year-firework-samples";

function fixture(){
 const nodes:{disconnect:ReturnType<typeof vi.fn>}[]=[];
 const sources:{start:ReturnType<typeof vi.fn>;stop:ReturnType<typeof vi.fn>;playbackRate:{value:number};onended:null|(()=>void)}[]=[];
 const param=()=>({value:0,setValueAtTime:vi.fn(),linearRampToValueAtTime:vi.fn(),cancelScheduledValues:vi.fn(),setTargetAtTime:vi.fn()});
 const node=()=>{const n={connect:vi.fn(),disconnect:vi.fn(),gain:param(),pan:param(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()};nodes.push(n);return n;};
 const ctx={state:"running",currentTime:1,destination:node(),
  decodeAudioData:vi.fn(async()=>({duration:.9})),
  createGain:vi.fn(node),createDynamicsCompressor:vi.fn(node),createStereoPanner:vi.fn(node),
  createBufferSource:vi.fn(()=>{const n={...node(),start:vi.fn(),stop:vi.fn(),playbackRate:{value:1},onended:null as null|(()=>void)};sources.push(n);return n;})};
 const fetcher=vi.fn(async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(32)}));
 const player=createFireworkSamplePlayer(fetcher as unknown as typeof fetch);
 return {player,ctx:ctx as unknown as AudioContext,raw:ctx,fetcher,nodes,sources};
}
describe("local New Year firework samples",()=>{
 it("preloads only the nine local cues, decodes after activation and plays with pan and duration",async()=>{
  const f=fixture();f.player.preload();await Promise.resolve();
  expect(f.fetcher).toHaveBeenCalledTimes(9);
  expect(f.raw.decodeAudioData).not.toHaveBeenCalled();
  f.player.setVolume(.7);f.player.activate(f.ctx);
  expect(await f.player.play("launch",2,.7,.8)).toBe(true);
  expect(f.sources).toHaveLength(1);expect(f.sources[0].playbackRate.value).toBeCloseTo(1.125);
  expect(await f.player.play("burst",4,-.5)).toBe(true);
  f.player.dispose();expect(f.sources.every(s=>s.stop.mock.calls.length===1)).toBe(true);
  expect(f.nodes.slice(1).every(n=>n.disconnect.mock.calls.length>0)).toBe(true);
 });
 it("does not play invalid, muted, suspended or stale requests",async()=>{
  const f=fixture();f.player.preload();f.player.activate(f.ctx);
  expect(await f.player.play("launch",0,0)).toBe(false);
  f.player.setVolume(.7);
  expect(await f.player.play("burst",5,0)).toBe(false);
  const pending=f.player.play("burst",0,0);f.player.stop();
  expect(await pending).toBe(false);
  f.raw.state="suspended";expect(await f.player.play("burst",0,0)).toBe(false);
  expect(f.sources).toHaveLength(0);f.player.dispose();
 });
 it("bounds simultaneous voices and cancels them on mute",async()=>{
  const f=fixture();f.player.setVolume(.7);f.player.activate(f.ctx);
  for(let i=0;i<12;i++)expect(await f.player.play("burst",i%5,0)).toBe(true);
  expect(f.sources.slice(0,4).every(s=>s.stop.mock.calls.length===1)).toBe(true);
  f.player.setVolume(0);
  expect(f.sources.every(s=>s.stop.mock.calls.length===1)).toBe(true);
  f.player.dispose();
 });
 it("handles failed fetch/decode without throwing or replaying late",async()=>{
  const f=fixture();f.raw.decodeAudioData.mockRejectedValue(new Error("bad audio"));
  f.player.setVolume(.7);f.player.activate(f.ctx);
  expect(await f.player.play("launch",0,0,.9)).toBe(false);
  f.player.dispose();
 });
 it("fades the launch before apex even when the playback rate is bounded, without shortening the burst reverb",async()=>{
  const f=fixture();f.player.setVolume(.7);f.player.activate(f.ctx);
  f.raw.decodeAudioData.mockResolvedValue({duration:2.5});
  expect(await f.player.play("launch",0,0,.65)).toBe(true);
  const launchGain=f.raw.createGain.mock.results[0].value.gain;
  expect(f.sources[0].playbackRate.value).toBe(1.4);
  const end=launchGain.linearRampToValueAtTime.mock.calls.at(-1);
  expect(end[0]).toBe(0);expect(end[1]).toBeLessThanOrEqual(1.65);
  expect(await f.player.play("burst",0,0)).toBe(true);
  const burstGain=f.raw.createGain.mock.results[2].value.gain;
  expect(burstGain.linearRampToValueAtTime.mock.calls).toEqual([[.58,1.005]]);
  f.player.dispose();
 });
});
