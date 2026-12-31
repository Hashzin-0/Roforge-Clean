import {readFileSync} from 'node:fs';
import {afterEach,describe,expect,it,vi} from 'vitest';
import {petVoice,petVoiceRate,playOriginalPetCall,preparePetCall} from './voices';

const kinds=['cat','dog','pug','dachshund','hamster','rabbit'] as const;
const bank=(voice:typeof kinds[number])=>JSON.parse(readFileSync(new URL(`../../../public/pet-voices/${voice}.json`,import.meta.url),'utf8')) as string[];

afterEach(()=>vi.unstubAllGlobals());

describe('original vocal call',()=>{
 it('keeps each original voice bank distinct, with the cat coats on the native pitch',()=>{
  expect(kinds.flatMap(k=>bank(k)).length).toBe(21);
  expect(new Set(kinds.flatMap(k=>bank(k))).size).toBe(21);
  for(const k of kinds)for(const x of bank(k))expect(Buffer.from(x,'base64').toString('ascii',0,3)).toBe('ID3');
  expect(['off','orange','black','dog','pug','dachshund','hamster','rabbit'].map(petVoice)).toEqual(['cat','cat','cat','dog','pug','dachshund','hamster','rabbit']);
  expect(petVoiceRate('orange')).toBe(.88);expect(petVoiceRate('black')).toBe(1.06);
 });

 it('uses only the opted-in species bank, plays a decoded source, respects mute, and varies call',async()=>{
  const net=vi.fn(async()=>new Response(JSON.stringify(bank('cat'))));
  vi.stubGlobal('fetch',net);
  const decode=vi.fn(async (bytes:ArrayBuffer)=>({id:Buffer.from(bytes).toString('base64')}));
  const seq:{buffer:unknown;rate:number;at:number}[]=[];
  let now=4;
  const ctx={
   state:'running',get currentTime(){return now;},decodeAudioData:decode,destination:{},
   createBufferSource(){return {buffer:null,playbackRate:{value:1},onended:null,
    connect(){return this;},disconnect(){},start(at:number){seq.push({buffer:this.buffer,rate:this.playbackRate.value,at});}};},
   createGain(){return {gain:{value:1},connect(){return this;},disconnect(){}};},
  } as unknown as AudioContext;
  await expect(playOriginalPetCall(ctx,'orange',{volume:0})).resolves.toBe(false);
  expect(net).not.toHaveBeenCalled();
  await preparePetCall('orange');
  await expect(playOriginalPetCall(ctx,'orange',{volume:.7,rng:()=>0})).resolves.toBe(true);
  await expect(playOriginalPetCall(ctx,'orange',{volume:.7,rng:()=>0})).resolves.toBe(false);
  now=5;
  await expect(playOriginalPetCall(ctx,'orange',{volume:.7,rng:()=>0})).resolves.toBe(true);
  expect(net.mock.calls).toHaveLength(1);
  expect(decode).toHaveBeenCalledTimes(2);
  expect(seq.map(x=>x.rate)).toEqual([.88,.88]);
  expect(seq[0].buffer).not.toEqual(seq[1].buffer);
 });
});
