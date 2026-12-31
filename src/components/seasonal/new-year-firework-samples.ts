import {FIREWORK_LAUNCH_COUNT,FIREWORK_BURST_COUNT} from "./new-year-firework-flight";

export type FireworkSampleKind="launch"|"burst";
export interface FireworkSamplePlayer {
 preload():void;
 activate(context:AudioContext):void;
 setVolume(volume:number):void;
 play(kind:FireworkSampleKind,variant:number,pan:number,duration?:number):Promise<boolean>;
 stop():void;
 dispose():void;
}
const counts={launch:FIREWORK_LAUNCH_COUNT,burst:FIREWORK_BURST_COUNT};
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const now=()=>typeof performance!=="undefined"?performance.now():Date.now();
type Voice={source:AudioBufferSourceNode;nodes:AudioNode[];finish:()=>void};

/** Short, locally hosted edits of the supplied launch/burst recordings.
 * Network fetches are limited to an active New Year scene. Decoding and
 * playback require an already unlocked AudioContext; no autoplay is used. */
export function createFireworkSamplePlayer(fetcher:typeof fetch=fetch):FireworkSamplePlayer {
 let context:AudioContext|undefined,volume=0,dead=false,epoch=0,abort:AbortController|undefined;
 let master:GainNode|undefined,compress: DynamicsCompressorNode|undefined;
 const bytes=new Map<string,Promise<ArrayBuffer|undefined>>();
 const decoded=new Map<string,Promise<AudioBuffer|undefined>>();
 const voices=new Set<Voice>();
 const key=(kind:FireworkSampleKind,index:number)=>kind+"-"+(index+1);
 const disconnect=(nodes:AudioNode[])=>{for(const n of nodes)try{n.disconnect();}catch{/* already disconnected */}};
 function stop(){
  epoch++;
  for(const v of [...voices]){try{v.source.stop();}catch{/* already ended */}v.finish();}
 }
 function preload(){
  if(dead||abort||typeof AbortController==="undefined")return;
  abort=new AbortController();
  for(const kind of ["launch","burst"] as const)for(let i=0;i<counts[kind];i++){
   const k=key(kind,i);
   // A failed optional cue never rejects into the UI or blocks the others.
   const request=Promise.resolve().then(()=>fetcher("/audio/new-year/"+k+".mp3",{
    signal:abort!.signal,cache:"force-cache"
   })).then(r=>r.ok?r.arrayBuffer():undefined).catch(()=>undefined);
   bytes.set(k,request);
  }
 }
 function decode(k:string){
  const cached=decoded.get(k);if(cached)return cached;
  const ctx=context,raw=bytes.get(k);
  if(!ctx||!raw)return Promise.resolve(undefined);
  const result=raw.then(data=>data&&!dead&&context===ctx?ctx.decodeAudioData(data.slice(0)):undefined).catch(()=>undefined);
  decoded.set(k,result);return result;
 }
 function activate(ctx:AudioContext){
  if(dead)return;
  if(context&&context!==ctx){stop();if(master)disconnect([master]);if(compress)disconnect([compress]);master=undefined;compress=undefined;decoded.clear();}
  context=ctx;preload();
  for(const k of bytes.keys())void decode(k);
 }
 function setVolume(v:number){
  volume=Number.isFinite(v)?clamp(v,0,1):0;
  if(!volume)stop();
  if(master&&context){master.gain.cancelScheduledValues(context.currentTime);master.gain.setTargetAtTime(volume,context.currentTime,.015);}
 }
 function route(ctx:AudioContext){
  if(master)return master;
  master=ctx.createGain();master.gain.value=volume;
  compress=ctx.createDynamicsCompressor();compress.threshold.value=-12;compress.knee.value=8;
  compress.ratio.value=4;compress.attack.value=.003;compress.release.value=.15;
  master.connect(compress);compress.connect(ctx.destination);return master;
 }
 async function play(kind:FireworkSampleKind,variant:number,pan:number,duration?:number){
  const ctx=context,stamp=epoch,started=now();
  if(dead||!ctx||ctx.state!=="running"||!volume||!Number.isInteger(variant)||variant<0||variant>=counts[kind])return false;
  const buffer=await decode(key(kind,variant));
  // Do not play stale audio after navigation, mute, a slow fetch or a
  // background tab. Visual interaction must never wait for audio.
  if(!buffer||dead||stamp!==epoch||context!==ctx||ctx.state!=="running"||!volume||now()-started>250)return false;
  if(voices.size>=8){
   const oldest=voices.values().next().value;
   if(oldest){try{oldest.source.stop();}catch{/* ended */}oldest.finish();}
  }
  const source=ctx.createBufferSource(),gain=ctx.createGain(),owned:AudioNode[]=[source,gain],at=ctx.currentTime;
  source.buffer=buffer;
  const tailTime=kind==="launch"&&duration&&duration>0?duration-Math.max(0,now()-started)/1000:undefined;
  if(tailTime!==undefined&&tailTime<=.03){disconnect(owned);return false;}
  if(tailTime!==undefined)source.playbackRate.value=clamp(buffer.duration/tailTime,.7,1.4);
  gain.gain.setValueAtTime(0,at);
  gain.gain.linearRampToValueAtTime(kind==="launch"?.50:.58,at+.005);
  // When rate limits would make a longer sample overrun, end its audible
  // envelope at arrival. Burst samples retain their full reverb tails.
  if(tailTime!==undefined){
   gain.gain.setValueAtTime(.50,at+Math.max(.005,tailTime-.035));
   gain.gain.linearRampToValueAtTime(0,at+tailTime);
  }
  source.connect(gain);
  const output=route(ctx);
  if(typeof ctx.createStereoPanner==="function"){
   const p=ctx.createStereoPanner();p.pan.value=clamp(Number.isFinite(pan)?pan:0,-.85,.85);
   gain.connect(p);p.connect(output);owned.push(p);
  }else gain.connect(output);
  let ended=false;
  const voice:Voice={source,nodes:owned,finish:()=>{
   if(ended)return;ended=true;source.onended=null;disconnect(owned);voices.delete(voice);
  }};
  voices.add(voice);source.onended=voice.finish;
  try{source.start(at);return true;}catch{voice.finish();return false;}
 }
 function dispose(){
  if(dead)return;dead=true;stop();abort?.abort();bytes.clear();decoded.clear();
  if(master)disconnect([master]);if(compress)disconnect([compress]);
  master=undefined;compress=undefined;context=undefined;
 }
 return {preload,activate,setVolume,play,stop,dispose};
}
