import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {describe,expect,it} from "vitest";

describe("microphone worklet",()=>{
 it.each([8000,16000,44100,48000])("resamples %i Hz to 16 kHz PCM",rate=>{
  const frames:ArrayBuffer[]=[];
  class Processor {port={postMessage:(frame:ArrayBuffer)=>frames.push(frame)};}
  let Capture:typeof Processor|undefined;
  runInNewContext(readFileSync("public/audio-processors/roforge-voice-capture.worklet.js","utf8"),{
   AudioWorkletProcessor:Processor,sampleRate:rate,ArrayBuffer,DataView,Math,
   registerProcessor:(_name:string,constructor:typeof Processor)=>{Capture=constructor;}
  });
  if(!Capture)throw Error("Processor not registered");
  const capture=new (Capture as unknown as new()=>Processor&{process:(inputs:Float32Array[][])=>boolean})();
  const input=new Float32Array(Math.ceil(rate*.16)).fill(.5);
  for(let i=0;i<input.length;i+=128)capture.process([[input.subarray(i,i+128)]]);
  expect(frames.length).toBe(2);
  for(const frame of frames){
   expect(frame.byteLength).toBe(2560);
   expect(new DataView(frame).getInt16(0,true)).toBe(16384);
  }
 });
});
