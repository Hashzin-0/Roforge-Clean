"use client";

import {audioStartForDelay,createCeremonyTrack,CEREMONY_SECONDS_AFTER,type CeremonyTrack} from "./new-year-ceremony-track";
import {createFireworkSamplePlayer,type FireworkSamplePlayer} from "./new-year-firework-samples";
import {readVisualPreferences} from "@/lib/visual-preferences";
import {readSeasonalAudioConsent,SEASONAL_AUDIO_EVENT} from "@/lib/seasonal-audio-consent";

/**
 * Original non-musical procedural sound effects for the celestial clock.
 * No assets, fetches, audio libraries, workers or services. The synthesizer
 * accepts BaseAudioContext so exactly the same graph can be rendered using
 * OfflineAudioContext for auditions; the live controller alone owns autoplay,
 * wall-clock synchronization, gesture gating and visibility.
 */
const clamp=(n:number,min=0,max=1)=>Math.max(min,Math.min(max,n));
const validVolume=(n:number)=>Number.isFinite(n)?clamp(n):0;
const EPS=.0001;
type Cancel=()=>void;
export interface NewYearAudioSynth {
 setVolume(volume:number):void;
 tick(at:number,intensity:number,counter:boolean):void;
 riser(at:number,duration:number,progress:number):Cancel;
 midnight(at:number):void;
 bellOnly?(at:number):void;
 scheduleMidnight?(at:number):Cancel;
 firework(at:number,seed:number,pan?:number):void;
 stopAll():void;
 dispose():void;
}
type Routing={master:GainNode;echoInput:GainNode;nodes:AudioNode[];};
type Voice={source:AudioScheduledSourceNode;cancel:Cancel};
function disconnect(nodes:AudioNode[]){
 for(const node of nodes){try{node.disconnect();}catch{/* Closed graph. */}}
}
function safeStop(source:AudioScheduledSourceNode){
 try{source.stop();}catch{/* Already stopped or never started. */}
}
const whiteNoise=(seed:number)=>{
 let state=seed|0;
 return ()=>{
  state=(Math.imul(1664525,state)+1013904223)|0;
  return (state>>>0)/2147483648-1;
 };
};
function seeded(seed:number){
 let n=Math.imul(seed^(seed>>>16),0x7feb352d);
 n=Math.imul(n^(n>>>15),0x846ca68b);
 return ((n^(n>>>16))>>>0)/4294967295;
}

/** The same synthesizer is used for live output and offline WAV validation.
 * Zero volume allocates no graph, buffers, source nodes or reverberation. */
export function createNewYearAudioSynth(context:BaseAudioContext,initialVolume:number):NewYearAudioSynth {
 let volume=validVolume(initialVolume),graph:Routing|undefined,noiseBuffer:AudioBuffer|undefined,bellBuffer:AudioBuffer|undefined,dead=false;
 const voices=new Set<Voice>();
 const destroyGraph=()=>{if(graph){disconnect(graph.nodes);graph=undefined;}};
 const createRouting=():Routing|null=>{
  if(dead||!volume)return null;
  if(graph)return graph;
  const master=context.createGain(),compress=context.createDynamicsCompressor(),echoInput=context.createGain();
  master.gain.value=.87*volume;
  compress.threshold.value=-16;compress.knee.value=12;compress.ratio.value=4;
  compress.attack.value=.0025;compress.release.value=.21;
  master.connect(compress);compress.connect(context.destination);
  echoInput.gain.value=1;
  // Sparse early reflections plus a decaying late-field tail. Stereo
  // spread gives the dry tick a precise location, then audible short
  // metallic echoes; longer reflections darken with distance. Finite taps
  // are cheap, have no runaway feedback and can be discarded on mute.
  const nodes:AudioNode[]=[master,compress,echoInput];
  for(const [delay,gain,damping,pan] of [
   [.041,.28,6900,-.22],[.086,.34,5400,.28],[.147,.23,3800,-.45],
   [.223,.17,3100,.44],[.341,.13,2400,-.27],[.479,.095,1900,.32],
   [.661,.065,1400,-.38],[.893,.040,1050,.40],[1.173,.025,780,-.17],
  ] as const){
   const tap=context.createDelay(1.25),low=context.createBiquadFilter(),wet=context.createGain();
   tap.delayTime.value=delay;low.type="lowpass";low.frequency.value=damping;low.Q.value=.55;wet.gain.value=gain;
   echoInput.connect(tap);tap.connect(low);low.connect(wet);
   if(typeof context.createStereoPanner==="function"){
    const spread=context.createStereoPanner();spread.pan.value=pan;wet.connect(spread);spread.connect(master);nodes.push(spread);
   }else wet.connect(master);
   nodes.push(tap,low,wet);
  }
  graph={master,echoInput,nodes};return graph;
 };
 const noise=()=>{
  if(noiseBuffer)return noiseBuffer;
  const buffer=context.createBuffer(1,Math.ceil(context.sampleRate*4),context.sampleRate),data=buffer.getChannelData(0),rand=whiteNoise(0x4e595332);
  for(let i=0;i<data.length;i++)data[i]=rand();
  noiseBuffer=buffer;return buffer;
 };
 /**
  * A struck bell is a set of damped, non-harmonic structural modes, not
  * a pitched saw/square tone. Modal synthesis follows Karjalainen,
  * Välimäki & Esquef (DAFx-02, “Efficient Modeling and Synthesis of Bell-like Sounds”):
  * https://www.dafx.de/paper-archive/2002/DAFX02_Karjalainen_Valimaki_Esquef_bell-like_sounds.pdf
  * The original idealised bronze-shell coefficients are our own design.
  * Hum/prime/tierce/quint/nominal and split higher modes beat naturally.
  * Recurrence computes each damped sine without per-sample trig; at most
  * 6s × 32kHz, once per context, reused by each physical clapper strike.
  */
 const bronzeBell=()=>{
  if(bellBuffer)return bellBuffer;
  const rate=Math.min(context.sampleRate,32000),length=Math.ceil(rate*5.65);
  const buf=context.createBuffer(1,length,rate),samples=buf.getChannelData(0);
  const modes=[
   // frequency Hz, relative amplitude, e-folding decay seconds
   [145.35,.22,1.80],[146.72,.13,1.68],[289.6,.56,1.30],[292.1,.21,1.18],
   [348.8,.27,.86],[351.3,.14,.78],[434.4,.16,.72],[578.2,.69,.95],
   [582.9,.26,.83],[738.8,.15,.50],[869.1,.18,.42],[1167.5,.19,.30],
   [1473.6,.12,.22],[2018.2,.071,.13],[2741.7,.042,.08],[3996.0,.037,.052],
  ] as const;
  for(const [freq,amplitude,tau] of modes){
   if(freq>=rate*.45)continue;
   const radius=Math.exp(-1/(rate*tau)),theta=2*Math.PI*freq/rate,coef=2*radius*Math.cos(theta),r2=radius*radius;
   let prev=0,curr=amplitude*radius*Math.sin(theta);
   // Stop a partial once below -82 dB relative to its initial level.
   const end=Math.min(length,Math.ceil(tau*9.45*rate));
   for(let i=1;i<end;i++){
    samples[i]+=curr;
    const next=coef*curr-r2*prev;prev=curr;curr=next;
   }
  }
  // Finite attack and tail avoid a click while retaining the broad
  // clapper strike. Normalize once for safe reuse even across devices.
  let peak=0;
  for(let i=0;i<length;i++){
   samples[i]*=Math.min(1,i/(rate*.0025),(length-1-i)/(rate*.085));
   peak=Math.max(peak,Math.abs(samples[i]));
  }
  if(peak>0)for(let i=0;i<length;i++)samples[i]*=.91/peak;
  bellBuffer=buf;return buf;
 };
 const wireSource=(source:AudioScheduledSourceNode,env:GainNode,inserts:AudioNode[],route:Routing,send:number,pan:number|undefined)=>{
  let prev:AudioNode=source;
  for(const node of inserts){prev.connect(node);prev=node;}
  prev.connect(env);
  const owned:AudioNode[]=[source,...inserts,env];
  if(pan!==undefined&&typeof context.createStereoPanner==="function"){
   const stereo=context.createStereoPanner();stereo.pan.value=clamp(pan,-1,1);env.connect(stereo);stereo.connect(route.master);owned.push(stereo);
  }else env.connect(route.master);
  if(send>0){
   const wet=context.createGain();wet.gain.value=clamp(send,0,.85);
   env.connect(wet);wet.connect(route.echoInput);owned.push(wet);
  }
  return owned;
 };
 const beginVoice=(source:AudioScheduledSourceNode,owned:AudioNode[],at:number,end:number,start:()=>void):Cancel=>{
  // Even if a device stalls for a frame, the bounded voice pool cannot
  // accumulate more than the planned concurrent transients.
  if(voices.size>=64)voices.values().next().value?.cancel();
  let ended=false;
  const finish=()=>{
   if(ended)return;ended=true;source.onended=null;disconnect(owned);voices.delete(voice);
  };
  const voice:Voice={source,cancel:()=>{if(!ended){safeStop(source);finish();}}};
  voices.add(voice);source.onended=finish;
  try{start();source.stop(Math.max(at+.005,end));}
  catch{voice.cancel();}
  return voice.cancel;
 };
 function envelope(gain:AudioParam,at:number,peak:number,attack:number,decay:number){
  gain.setValueAtTime(EPS,at);
  gain.linearRampToValueAtTime(Math.max(EPS,peak),at+Math.max(.001,attack));
  gain.exponentialRampToValueAtTime(EPS,at+Math.max(attack+.002,decay));
 }
 function hiss(at:number,length:number,peak:number,frequency:number,type:BiquadFilterType,send:number,seed:number,pan?:number,attack=.007){
  const route=createRouting();if(!route)return;
  const source=context.createBufferSource();source.buffer=noise();
  const filter=context.createBiquadFilter();filter.type=type;filter.frequency.value=clamp(frequency,30,context.sampleRate*.45);filter.Q.value=.78;
  const env=context.createGain();envelope(env.gain,at,peak,attack,length);
  const owned=wireSource(source,env,[filter],route,send,pan);
  return beginVoice(source,owned,at,at+length+.025,()=>source.start(at,seeded(seed)*Math.max(0,3.95-length)));
 }
 function ring(at:number,freq:number,peak:number,attack:number,decay:number,send:number,pan?:number){
  const route=createRouting();if(!route)return;
  const osc=context.createOscillator();osc.type="sine";osc.frequency.value=freq;
  const env=context.createGain();envelope(env.gain,at,peak,attack,decay);
  const owned=wireSource(osc,env,[],route,send,pan);
  return beginVoice(osc,owned,at,at+decay+.025,()=>osc.start(at));
 }
 function tick(at:number,intensity:number,counter:boolean){
  if(!volume||dead)return;
  const k=clamp(intensity),wet=.28+.43*k,decay=.075+.065*k;
  // Escapement: tiny broadband strike + independently damped steel
  // resonances, NOT a beep. The short echo (41/86/147ms) grows as the
  // deadline approaches. Its metallic timbre persists at modest volume.
  // Contact-driven modal inspiration: https://www.cs.ubc.ca/labs/lci/papers/docs2001/van-foleyautomatic.pdf
  hiss(at,.040+.028*k,.16+.19*k,3450,"bandpass",wet,Math.round(at*1000)+31,undefined,.0015);
  ring(at,1213,.10+.10*k,.001,decay,wet,-.055);
  ring(at+.001,1819,.067+.076*k,.001,decay*.77,wet,.055);
  ring(at+.002,2687,.035+.061*k,.001,decay*.54,wet,.025);
  ring(at+.003,4130,.014+.024*k,.001,decay*.30,wet);
  if(counter){
   // Lower ratchet tooth and metallic return click remain perceptually
   // separate from the sharply defined clock hand.
   hiss(at+.078,.074,.077+.074*k,825,"bandpass",wet*.70,Math.round(at*1000)+73,undefined,.002);
   ring(at+.079,483,.036+.032*k,.002,.080,wet*.64);
   hiss(at+.127,.038,.060+.049*k,2100,"bandpass",wet*.63,Math.round(at*1000)+79,undefined,.001);
  }
 }
 function riser(at:number,duration:number,progress:number):Cancel{
  const length=clamp(duration,.025,10.2),p=clamp(progress),route=createRouting();
  if(!route||duration<=0||length<.09)return ()=>{};
  const cancels:Cancel[]=[];
  // Shepard–Risset-inspired octave-layer glissando, shaped as a finite
  // sound-design build rather than a musical phrase or a volume-only
  // noise wash. See DOI 10.3389/fpsyg.2016.00300 and the Web Audio API
  // exponential-frequency automation (sample-accurate on the audio thread).
  // The layers hand the spectrum upward, with progressively audible high
  // harmonics, while the low pressure foundation gives it physical weight.
  const pitchScale=(u:number)=>Math.pow(7.9,u);
  const attack=Math.min(.075,length*.19),fall=Math.min(.055,length*.18);
  const gainBuild=(gain:AudioParam,level:(u:number)=>number)=>{
   gain.setValueAtTime(EPS,at);
   gain.linearRampToValueAtTime(Math.max(EPS,level(p)),at+attack);
   for(let i=1;i<=8;i++){
    const q=i/8,u=p+(1-p)*q;
    gain.linearRampToValueAtTime(Math.max(EPS,level(u)),at+attack+(length-attack-fall)*q);
   }
   gain.exponentialRampToValueAtTime(EPS,at+length);
  };
  for(const [base,amplitude,type,pan,band] of [
   [55,.15,"sine",-.04,0],[110,.18,"triangle",.04,1],
   [220,.10,"sine",-.23,2],[441.3,.07,"triangle",.23,3],
  ] as const){
   const osc=context.createOscillator();osc.type=type;
   osc.frequency.setValueAtTime(base*pitchScale(p),at);
   osc.frequency.exponentialRampToValueAtTime(base*pitchScale(1),at+length);
   const filter=context.createBiquadFilter(),env=context.createGain();
   filter.type="lowpass";filter.Q.value=band===1?.88:.55;
   filter.frequency.setValueAtTime(clamp(250+base*1.7*pitchScale(p),140,6200),at);
   filter.frequency.exponentialRampToValueAtTime(clamp(250+base*2.4*pitchScale(1),140,6800),at+length);
   gainBuild(env.gain,u=>{
    // Lower layer is already felt, but is gradually ceded to the
    // opening mid and high layers. No monotonous fixed-volume siren.
    const rise=.24+.76*Math.pow(u,1.35);
    const spectral=band===0?(1-.49*u):band===1?(.69+.31*u):
      band===2?(.25+.75*u):(.09+.91*u*u);
    return amplitude*rise*spectral;
   });
   const owned=wireSource(osc,env,[filter],route,.15+band*.035,pan);
   cancels.push(beginVoice(osc,owned,at,at+length+.015,()=>osc.start(at)));
  }
  for(const band of ["air","rumble"] as const){
   const source=context.createBufferSource();source.buffer=noise();source.loop=true;
   const filter=context.createBiquadFilter(),env=context.createGain();
   filter.type=band==="air"?"bandpass":"lowpass";
   const first=band==="air"?510*Math.pow(5.9,p):67*Math.pow(1.9,p),last=band==="air"?3009:127.3;
   filter.frequency.setValueAtTime(first,at);filter.frequency.exponentialRampToValueAtTime(last,at+length);
   filter.Q.value=band==="air"?1.08:.70;
   gainBuild(env.gain,u=>band==="air"?.025+.24*u*u:.060+.12*u*u);
   const owned=wireSource(source,env,[filter],route,band==="air"?.25:.12,undefined);
   cancels.push(beginVoice(source,owned,at,at+length+.016,()=>source.start(at,band==="air"?.45:1.78)));
  }
  // Generate the small, reusable bell during the countdown instead of
  // allocating its modal data at the visual midnight burst.
  bronzeBell();
  return ()=>cancels.forEach(cancel=>cancel());
 }
 function midnight(at:number):Cancel{
  const route=createRouting();if(!route)return ()=>{};
  const pending:Cancel[]=[];
  const keep=(c:Cancel|undefined)=>{if(c)pending.push(c);};
  // The impact has a long low tail independent of the four bell notes.
  keep(ring(at,53,.49,.004,2.45,.47,0));
  keep(ring(at+.003,106,.19,.004,1.15,.35,0));
  keep(hiss(at,.14,.19,780,"lowpass",.25,5901,0,.002));
  // Centered upper body survives mono phone speakers even when the
  // sub-bass is inaudible. Short, inharmonic modes keep the strike distinct
  // from the sustained bell notes; its low tail and reverb remain intact.
  keep(ring(at+.001,264,.16,.002,.48,.28,0));
  keep(ring(at+.002,397,.10,.002,.34,.24,0));
  keep(ring(at+.003,529,.065,.002,.22,.20,0));
  keep(hiss(at,.085,.09,680,"bandpass",.22,5902,0,.001));
  for(const [offset,rate,strength,pan] of [
   [0,1,.88,-.08],[.35,Math.pow(2,-5/12),.79,.08],
   [.73,Math.pow(2,-8/12),.78,-.04],[1.15,.5,.93,0]
  ] as const){
   const strike=at+offset,source=context.createBufferSource();
   source.buffer=bronzeBell();source.playbackRate.value=rate;
   const env=context.createGain();env.gain.value=.69*strength;
   const owned=wireSource(source,env,[],route,.64,pan);
   keep(beginVoice(source,owned,strike,strike+Math.min(7,5.65/rate),()=>source.start(strike)));
   keep(hiss(strike,.073,.20*strength,1850,"bandpass",.56,Math.round(strike*1000)+59,pan,.0015));
  }
  return ()=>pending.forEach(cancel=>cancel());
 }
 /** The closing chimes contain only the bronze modes and their reflections.
  * No impact, riser, noise burst or firework is added. */
 function bellOnly(at:number){
  const route=createRouting();if(!route)return;
  for(const [offset,rate,strength,pan] of [
   [0,1,.88,-.08],[.35,Math.pow(2,-5/12),.79,.08],
   [.73,Math.pow(2,-8/12),.78,-.04],[1.15,.5,.93,0]
  ] as const){
   const strike=at+offset,source=context.createBufferSource();
   source.buffer=bronzeBell();source.playbackRate.value=rate;
   const env=context.createGain();env.gain.value=.69*strength;
   const owned=wireSource(source,env,[],route,.64,pan);
   beginVoice(source,owned,strike,strike+Math.min(7,5.65/rate),()=>source.start(strike));
  }
 }
 function firework(at:number,seed:number,pan?:number){
  const route=createRouting();if(!route)return;
  const spread=pan===undefined?seeded(seed+1)*1.36-.68:clamp(pan,-.85,.85),
    scale=.85+seeded(seed*17+5)*.30;
  // Subtractive explosion synthesis: sharp air-pressure transient, a
  // falling low-end resonance, broad rolling body, separate aftershock
  // and irregular spark shower. Spectral and temporal variation creates
  // the impression of distinct bursts, not repeated sampled clicks.
  // Layered low/high procedural detail: https://www.cs.cornell.edu/projects/Sound/fire/
  // Perceptual SFX synthesis comparison: https://aes.org/publications/elibrary/elibrary-page/?id=22409
  const osc=context.createOscillator();osc.type="sine";
  osc.frequency.setValueAtTime(105+43*seeded(seed),at);
  osc.frequency.exponentialRampToValueAtTime(34+12*seeded(seed+1),at+.36);
  const sub=context.createGain();envelope(sub.gain,at,.53*scale,.009,.47);
  let owned=wireSource(osc,sub,[],route,.53,spread*.6);
  beginVoice(osc,owned,at,at+.49,()=>osc.start(at));
  // The initial broadband crack hits before a rolling, low-passed body.
  hiss(at,.17,.66*scale,1700+620*seeded(seed+5),"highpass",.57,seed+7,spread,.001);
  const boom=context.createBufferSource();boom.buffer=noise();boom.loop=true;
  const low=context.createBiquadFilter(),body=context.createGain();
  low.type="lowpass";low.Q.value=.86;
  low.frequency.setValueAtTime(670+260*seeded(seed+3),at);
  low.frequency.exponentialRampToValueAtTime(85+60*seeded(seed+4),at+.92);
  body.gain.setValueAtTime(EPS,at);body.gain.linearRampToValueAtTime(.72*scale,at+.016);
  body.gain.exponentialRampToValueAtTime(.25*scale,at+.145);
  body.gain.exponentialRampToValueAtTime(.045*scale,at+.43);
  body.gain.exponentialRampToValueAtTime(EPS,at+1.03);
  owned=wireSource(boom,body,[low],route,.65,spread);
  beginVoice(boom,owned,at,at+1.05,()=>boom.start(at,seeded(seed+27)*3));
  hiss(at+.068,.32,.29*scale,680+420*seeded(seed+9),"bandpass",.48,seed+17,spread,.008);
  // 18 non-periodic tiny pressure pops on a single filtered noise source:
  // the expanding cloud slows and loses brightness; the crackles rain
  // down with no per-spark node creation or draw-loop work.
  const rain=context.createBufferSource();rain.buffer=noise();rain.loop=true;
  const hp=context.createBiquadFilter(),lp=context.createBiquadFilter(),sparks=context.createGain();
  hp.type="highpass";hp.frequency.value=1850;hp.Q.value=.48;
  lp.type="lowpass";lp.Q.value=.60;lp.frequency.setValueAtTime(7800,at);
  lp.frequency.exponentialRampToValueAtTime(2800,at+1.40);
  const begin=at+.12+seeded(seed+43)*.06,end=at+1.5;
  sparks.gain.setValueAtTime(EPS,begin);
  let t=begin;
  for(let i=0;i<18;i++){
   const k=i/17,j=seeded(seed*71+i*139),d=.010+.026*j;
   t+=.030+.040*k+.029*seeded(seed*83+i*137);
   const gain=(.24+.19*j)*Math.pow(1-k,.81)*scale;
   sparks.gain.setValueAtTime(EPS,t);
   sparks.gain.linearRampToValueAtTime(Math.max(EPS,gain),t+.0015);
   sparks.gain.exponentialRampToValueAtTime(EPS,t+d);
   t+=d;
  }
  const finish=Math.max(end,t+.02);
  owned=wireSource(rain,sparks,[hp,lp],route,.48,spread*.86);
  beginVoice(rain,owned,begin,finish,()=>rain.start(begin,seeded(seed+23)*2.4));
  // Secondary small fizz, spatially wider than its initial crack.
  hiss(at+.28,.69,.10*scale,4800,"highpass",.44,seed+100,spread*.62,.032);
 }
 function stopAll(){
  for(const voice of [...voices])voice.cancel();
  // Discard the reflection network too, so reactivation cannot emit a
  // stale tail after mute, navigation or browser visibility suspension.
  destroyGraph();
 }
 return {
  setVolume(next){
   volume=validVolume(next);
   if(!volume){stopAll();return;}
   if(graph){
    const at=context.currentTime;
    graph.master.gain.cancelScheduledValues(at);
    graph.master.gain.setTargetAtTime(.87*volume,at,.018);
   }
  },
  tick,riser,midnight,bellOnly,scheduleMidnight:midnight,firework,stopAll,
  dispose(){dead=true;stopAll();noiseBuffer=undefined;bellBuffer=undefined;},
 };
}

export type NewYearAudioUpdate={
 nowMs:number;targetMs:number;runId?:string;lease?:number;visible?:boolean;clockRevision?:number;
};
export type NewYearAudioController={
 /** Preload optional local cursor cues only while the seasonal scene is active. */
 prepareInteractions(lease?:number):void;
 /** A trusted pointer/key gesture unlocks audio; the burst is called only
  * when the matching visual rocket reaches its apex. */
 interactionLaunch(event:Event,variant:number,pan:number,duration:number,lease?:number):boolean;
 interactionBurst(variant:number,pan:number,lease?:number):boolean;
 /** Reserve ownership for the currently mounted scene. Older leases
  * cannot stop, rewind or speak over the new scene. */
 start(runId:string):number;
 /** Must be called synchronously while handling a trusted user gesture.
  * AudioContext is never created by start(), update(), or a render. */
 unlock(event:Event):Promise<boolean>;
 update(sample:NewYearAudioUpdate):void;
 /** The update already recognizes midnight; calling this next to the
  * visual crossing is safe and idempotent. */
 midnight(lease?:number):boolean;
 /** Closing chimes only, once per run; never includes the midnight impact. */
 finalBell(lease?:number):boolean;
 /** Call only for each actual visual burst; no fabricated extra bursts. */
 firework(nowMs?:number,pan?:number,lease?:number):boolean;
 setVisible(visible:boolean,lease?:number):void;
 /** Release the scene lease and voices but retain the already unlocked
  * AudioContext; the admin preview and live scene may remount. */
 stop(lease?:number|string):void;
 dispose():void;
};
export type NewYearAudioDependencies={
 createContext?:()=>AudioContext|undefined;
 createSynth?:(context:BaseAudioContext,volume:number)=>NewYearAudioSynth;
 createInteractionPlayer?:()=>FireworkSamplePlayer;
 /** Set to null for isolated synthesis tests. */
 createCeremonyTrack?:(()=>CeremonyTrack)|null;
 readVolume?:()=>number;
 /** Explicit, separate permission; a generic gesture or terms acceptance is not consent. */
 authorized?:()=>boolean;
 visible?:()=>boolean;
 now?:()=>number;
 gestureAllowed?:(event:Event)=>boolean;
 ledger?:Set<string>;
 listen?:boolean;
 /** Idle suspension delay; zero disables the idle timer in a test. */
 idleDelayMs?:number;
};
type Run={
 id:string;key:string;targetMs:number;nowMs:number;wallMs:number;second:number;
 seenMidnight:boolean;celebrating:boolean;finalEligible:boolean;bursts:number[];trackScheduled:boolean;clockRevision:number;
};
const completedRuns=new Set<string>();
const remember=(ledger:Set<string>,key:string)=>{
 ledger.add(key);
 if(ledger.size>96){const old=ledger.values().next().value;if(old!==undefined)ledger.delete(old);}
};
function defaultContext():AudioContext|undefined{
 if(typeof window==="undefined")return;
 const Ctx=window.AudioContext??(window as Window&{webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
 if(!Ctx)return;
 try{return new Ctx({latencyHint:"interactive"});}catch{return;}
}
function defaultGesture(event:Event){
 // React callers must pass nativeEvent, not a fabricated event or a timer.
 if(!event?.isTrusted)return false;
 if(typeof navigator!=="undefined"&&navigator.userActivation&&!navigator.userActivation.isActive)return false;
 return true;
}
function defaultVisible(){return typeof document==="undefined"||!document.hidden;}
/** A live timeline driver. Timer gaps consume missed seconds rather than
 * playing a backlog. Midnight is remembered by semantic run ID (including
 * a unique preview ID), even when a route remounts the controller. */
export function createNewYearAudio(deps:NewYearAudioDependencies={}):NewYearAudioController{
 const getVolume=deps.readVolume??(()=>readVisualPreferences().feedbackVolume);
 const authorized=deps.authorized??(()=>readSeasonalAudioConsent()==="allowed");
 const getVisible=deps.visible??defaultVisible;
 const wallNow=deps.now??(()=>typeof performance!=="undefined"?performance.now():Date.now());
 const ledger=deps.ledger??completedRuns,gestureAllowed=deps.gestureAllowed??defaultGesture;
 const makeContext=deps.createContext??defaultContext,makeSynth=deps.createSynth??createNewYearAudioSynth;
 let context:AudioContext|undefined,synth:NewYearAudioSynth|undefined,riserCancel:Cancel|undefined;
 let interactionPlayer:FireworkSamplePlayer|undefined;
 let track:CeremonyTrack|undefined,trackPrepared=false,trackActivated=false;
 let fallbackMidnight:Cancel|undefined,fallbackScheduled=false;
 const makeTrack=deps.createCeremonyTrack===null?undefined:
  deps.createCeremonyTrack??(typeof window!=="undefined"?()=>createCeremonyTrack():undefined);
 const cancelFallback=()=>{fallbackMidnight?.();fallbackMidnight=undefined;fallbackScheduled=false;};
 const releaseTrack=()=>{track?.dispose();track=undefined;trackPrepared=false;trackActivated=false;};
 const makeInteractionPlayer=deps.createInteractionPlayer??(()=>createFireworkSamplePlayer());
 const getInteractionPlayer=()=>interactionPlayer??=makeInteractionPlayer();
 const releaseInteractions=()=>{interactionPlayer?.dispose();interactionPlayer=undefined;};
 let activeLease:number|undefined,activeId:string|undefined,leaseCounter=0;
 let visible=getVisible(),run:Run|undefined,dead=false,unlocked=false,skipTick=false,volume=0;
 let seed=1901,idleTimer:ReturnType<typeof setTimeout>|undefined,resuming=false;
 const idleDelay=deps.idleDelayMs??30000;
 const owns=(lease?:number|string)=>lease===undefined||
  (typeof lease==="number"?lease===activeLease:lease===activeId);
 const cancelIdle=()=>{if(idleTimer!==undefined){clearTimeout(idleTimer);idleTimer=undefined;}};
 const estimatedNow=()=>run?run.nowMs+Math.max(0,wallNow()-run.wallMs):0;
 const soundWindow=()=>{
  if(!run)return false;
  const remaining=run.targetMs-estimatedNow();
  return (!run.seenMidnight&&remaining<=10000&&remaining>=-1250)||
   (run.celebrating&&remaining<=0&&remaining>=-(CEREMONY_SECONDS_AFTER*1000));
 };
 const scheduleIdle=()=>{
  if(dead||idleDelay<=0||idleTimer!==undefined||!context||context.state!=="running"||typeof context.suspend!=="function")return;
  idleTimer=setTimeout(()=>{
   idleTimer=undefined;
   if(dead||!context||context.state!=="running"||(visible&&getVisible()&&validVolume(getVolume())&&(soundWindow()||run?.trackScheduled&&estimatedNow()<run.targetMs+CEREMONY_SECONDS_AFTER*1000)))return;
   silence();
   try{void context.suspend().catch(()=>{});}catch{/* Browser already suspended. */}
  },idleDelay);
 };
 const cancelRiser=()=>{riserCancel?.();riserCancel=undefined;};
 const silence=()=>{cancelRiser();cancelFallback();track?.stop();synth?.stopAll();interactionPlayer?.stop();if(run){run.celebrating=false;run.finalEligible=false;run.bursts=[];run.trackScheduled=false;}};
 const ready=(allowFinal=false)=>{
  // Read global volume on every synchronization, never create nodes at zero.
  volume=validVolume(getVolume());
  if(dead||!authorized()||!visible||!getVisible()||!volume){silence();scheduleIdle();return false;}
  if(!context||!unlocked)return false;
  if(run?.trackScheduled&&context.state==="running"){cancelIdle();track?.setVolume(volume);return true;}
  // Outside the last ten seconds (and the actual celebration), there is
  // no ticking, riser, sound graph allocation or audible loop.
  if(!allowFinal&&!soundWindow()&&!run?.trackScheduled){scheduleIdle();return false;}
  cancelIdle();
  if(context.state!=="running"){
   if(synth)silence();
   // Resumption is allowed only for a context that was genuinely unlocked
   // earlier. If the browser requires a new gesture, stay silent instead.
   if(context.state!=="closed"&&!resuming){
    const requested=context;resuming=true;
    try{void requested.resume().then(()=>{
     if(!dead&&context===requested&&requested.state==="running"&&ready()&&run){
      prepareTrack(run);if(!run.seenMidnight)ensureRiser(run);
     }
    }).catch(()=>{}).finally(()=>{resuming=false;});}catch{resuming=false;}
   }
   return false;
  }
  try{
   synth??=makeSynth(context,volume);
   synth.setVolume(volume);return true;
  }catch{silence();return false;}
 };
 const at=()=>context?.currentTime??0;
 const setVisible=(next:boolean,lease?:number)=>{
  if(!owns(lease)||dead||next===visible)return;
  visible=next;skipTick=true;
  if(!visible){silence();scheduleIdle();}
  else ready();
 };
 const start=(runId:string)=>{
  if(dead)return -1;
  cancelIdle();silence();releaseInteractions();releaseTrack();run=undefined;skipTick=false;
  activeId=runId;activeLease=++leaseCounter;
  return activeLease;
 };
 const stop=(lease?:number|string)=>{
  if(dead||!owns(lease))return;
  silence();releaseInteractions();releaseTrack();run=undefined;activeLease=undefined;activeId=undefined;skipTick=false;scheduleIdle();
 };
 async function unlock(event:Event):Promise<boolean>{
  if(dead||!authorized()||!gestureAllowed(event)||!visible||!getVisible()||!validVolume(getVolume()))return false;
  cancelIdle();
  try{
   // Context construction + resume happen synchronously within the
   // permitted gesture handler before the first await.
   context??=makeContext();
   if(!context)return false;
   if(context.state!=="running"&&context.state!=="closed")await context.resume();
   if(dead||context.state!=="running")return false;
   unlocked=true;
   if(interactionPlayer)interactionPlayer.activate(context);
   const ok=ready();
   if(run)prepareTrack(run);
   if(ok&&run&&!run.seenMidnight)ensureRiser(run);
   return true;
  }catch{return false;}
 }
 function scheduleTrack(){
  if(!authorized()||!track||!run||run.seenMidnight||run.trackScheduled||!context||context.state!=="running"||!unlocked||!visible||!getVisible())return;
  const v=validVolume(getVolume()),remaining=run.targetMs-estimatedNow();
  if(!v||remaining<=0||remaining>60000)return;
  // AudioContext time is monotonic. Schedule the entire mix at T-10s;
  // a late unlock seeks into it instead of delaying the midnight impact.
  const start=audioStartForDelay(context,(remaining-10000)/1000);
  if(track.schedule(start.at,start.late,v)){
   run.trackScheduled=true;cancelRiser();cancelFallback();synth?.stopAll();cancelIdle();
  }
 }
 function prepareTrack(r:Run){
  const remaining=r.targetMs-(r.nowMs+Math.max(0,wallNow()-r.wallMs));
  if(!authorized()||!makeTrack||r.seenMidnight||remaining<=0||remaining>60000||!visible||!getVisible()||!validVolume(getVolume()))return;
  track??=makeTrack();
  const current=track;
  if(!trackPrepared){
   trackPrepared=true;
   void current.prepare().then(ok=>{if(!ok&&track===current)trackActivated=true;}).catch(()=>{});
  }
  if(context&&unlocked&&!trackActivated){
   trackActivated=true;
   void current.activate(context).then(ok=>{if(ok&&track===current)scheduleTrack();}).catch(()=>{});
  }
  // Wake a previously unlocked, idle context early enough to schedule T−10
  // on the audio device. A browser may still require another user gesture.
  if(context&&unlocked&&context.state==="suspended"&&!resuming){
   const requested=context;resuming=true;cancelIdle();
   try{void requested.resume().then(()=>{
    if(!dead&&context===requested&&track===current)scheduleTrack();
   }).catch(()=>{}).finally(()=>{resuming=false;});}catch{resuming=false;}
  }
  scheduleTrack();
 }
 function ensureRiser(r:Run){
  const remaining=r.targetMs-(r.nowMs+Math.max(0,wallNow()-r.wallMs));
  if(r.trackScheduled||r.seenMidnight||remaining<=0||remaining>10000||!synth)return;
  if(!riserCancel)riserCancel=synth.riser(at(),remaining/1000,1-remaining/10000);
  if(!fallbackScheduled&&synth.scheduleMidnight){
   fallbackMidnight=synth.scheduleMidnight(context?audioStartForDelay(context,remaining/1000).at:at()+remaining/1000);fallbackScheduled=true;
  }
 }
 function update(sample:NewYearAudioUpdate){
  if(dead||!owns(sample.lease))return;
  const {nowMs,targetMs}=sample;
  if(!Number.isFinite(nowMs)||!Number.isFinite(targetMs))return;
  const id=sample.runId??`live:${targetMs}`;
  // Explicit leases cannot change semantic run. Without a lease we still
  // support a single owner and reset on an actual different target.
  if(activeLease!==undefined&&activeId!==id)return;
  if(sample.visible!==undefined)setVisible(sample.visible,sample.lease);
  const key=id+"@"+targetMs,second=Math.floor(nowMs/1000),received=wallNow(),revision=sample.clockRevision??0;
  if(run&&run.key===key&&run.clockRevision!==revision){silence();run=undefined;}
  if(!run||run.key!==key){
   silence();
   const already=ledger.has(key)||nowMs>=targetMs;
   run={id,key,targetMs,nowMs,wallMs:received,second,seenMidnight:already,celebrating:false,finalEligible:false,bursts:[],trackScheduled:false,clockRevision:revision};
   if(already)remember(ledger,key);
   if(!already)prepareTrack(run);
   if(ready()&&!already)ensureRiser(run);
   skipTick=false;return;
  }
  // Rewound or duplicate timestamps cannot replay a tick or a celebration.
  if(nowMs<=run.nowMs){ready();return;}
  const previous=run.nowMs,previousSecond=run.second;
  run.nowMs=nowMs;run.wallMs=received;run.second=second;
  const gap=nowMs-previous,skipped=skipTick||gap>1600;
  skipTick=false;
  prepareTrack(run);
  const audible=ready(),remaining=targetMs-nowMs;
  if(remaining<=0){
   cancelRiser();
   if(!run.seenMidnight){
    run.seenMidnight=true;
    const fresh=previous<targetMs&&nowMs-targetMs<=1250&&!skipped&&!ledger.has(key);
    remember(ledger,key);
    if(fresh&&audible){
     run.celebrating=true;run.finalEligible=true;
     if(!run.trackScheduled&&!fallbackScheduled)synth?.midnight(at());
    }
   }
   if(nowMs-targetMs>(CEREMONY_SECONDS_AFTER*1000)){run.celebrating=false;run.bursts=[];scheduleIdle();}
   return;
  }
  if(!audible||run.seenMidnight||run.trackScheduled||!synth)return;
  if(!skipped&&second===previousSecond+1&&remaining<=10000)
   synth.tick(at(),clamp(1-remaining/10000),true);
  ensureRiser(run);
 }
 function midnight(lease?:number){
  if(dead||!owns(lease)||!run)return false;
  if(!run.seenMidnight){
   const estimated=run.nowMs+Math.max(0,wallNow()-run.wallMs);
   if(estimated>=run.targetMs)update({nowMs:estimated,targetMs:run.targetMs,runId:run.id,lease});
  }
  return Boolean(run?.celebrating);
 }
 let finalBellRun:string|undefined;
 function finalBell(lease?:number){
  if(dead||!owns(lease)||!run||!run.finalEligible||finalBellRun===run.key)return false;
  const elapsed=estimatedNow()-run.targetMs;
  if(elapsed<20000||elapsed>35000||!ready(true)||!synth?.bellOnly)return false;
  finalBellRun=run.key;synth.bellOnly(at());return true;
 }
 function firework(nowMs?:number,pan?:number,lease?:number){
  if(dead||!owns(lease)||!run||!run.celebrating)return false;
  const when=Number.isFinite(nowMs)?nowMs!:run.nowMs+Math.max(0,wallNow()-run.wallMs);
  const elapsed=when-run.targetMs;
  // The recorded ceremony already contains the fireworks. Do not double it
  // with the procedural fallback; pointer fireworks have their own player.
  if(run.trackScheduled)return false;
  if(elapsed<0||elapsed>CEREMONY_SECONDS_AFTER*1000||!ready()||!synth)return false;
  // Midnight has two simultaneous visual bursts; allow that pair while
  // rejecting accidental duplicate loops and keeping the graph bounded.
  run.bursts=run.bursts.filter(t=>when-t<170);
  if(run.bursts.length>=2)return false;
  run.bursts.push(when);
  synth.firework(at(),++seed,pan);return true;
 }
 const onVisibility=()=>setVisible(getVisible());
 function prepareInteractions(lease?:number){
  if(dead||!authorized()||!owns(lease)||!validVolume(getVolume())||!visible||!getVisible())return;
  const player=getInteractionPlayer();player.setVolume(validVolume(getVolume()));player.preload();
  if(context&&unlocked)player.activate(context);
 }
 function interactionLaunch(event:Event,variant:number,pan:number,duration:number,lease?:number){
  if(dead||!authorized()||!owns(lease)||!gestureAllowed(event)||!validVolume(getVolume())||!visible||!getVisible())return false;
  const owner=activeLease,requested=wallNow();
  // unlock() creates/resumes the context synchronously inside this trusted
  // event. A stale scene must never start a sound after the promise resolves.
  void unlock(event).then(ok=>{
   if(!ok||dead||owner!==activeLease||!owns(lease)||!visible||!getVisible()||!context)return;
   const v=validVolume(getVolume());if(!v)return;
   const player=getInteractionPlayer();player.setVolume(v);player.preload();player.activate(context);
   // An unlock/decode may cost a few milliseconds. Never extend the tail
   // into the quiet apex interval, nor play a launch that already elapsed.
   const remaining=duration-Math.max(0,wallNow()-requested)/1000;
   if(remaining<=.03)return;
   cancelIdle();void player.play("launch",variant,pan,remaining).catch(()=>false);scheduleIdle();
  }).catch(()=>{});
  return true;
 }
 function interactionBurst(variant:number,pan:number,lease?:number){
  if(dead||!authorized()||!owns(lease)||!visible||!getVisible()||!unlocked||!context||context.state!=="running"||!interactionPlayer)return false;
  const v=validVolume(getVolume());if(!v)return false;
  interactionPlayer.setVolume(v);interactionPlayer.activate(context);
  cancelIdle();void interactionPlayer.play("burst",variant,pan).catch(()=>false);scheduleIdle();return true;
 }
 const onPreferences=()=>{
  // Revocation stops already scheduled sources immediately, including tails.
  if(!authorized()){silence();scheduleIdle();return;}
  if(activeLease!==undefined)prepareInteractions(activeLease);
  track?.setVolume(validVolume(getVolume()));
  interactionPlayer?.setVolume(validVolume(getVolume()));
  if(run)prepareTrack(run);
  if(ready()&&run&&!run.seenMidnight)ensureRiser(run);
 };
 const listen=deps.listen!==false&&typeof window!=="undefined"&&typeof document!=="undefined";
 if(listen){
  document.addEventListener("visibilitychange",onVisibility);
  window.addEventListener("roforge-visual-preferences",onPreferences);
  window.addEventListener(SEASONAL_AUDIO_EVENT,onPreferences);
  window.addEventListener("storage",onPreferences);
 }
 function dispose(){
  if(dead)return;stop();dead=true;cancelIdle();
  if(listen){
   document.removeEventListener("visibilitychange",onVisibility);
   window.removeEventListener("roforge-visual-preferences",onPreferences);
   window.removeEventListener(SEASONAL_AUDIO_EVENT,onPreferences);
   window.removeEventListener("storage",onPreferences);
  }
  synth?.dispose();synth=undefined;
  if(context&&context.state!=="closed")try{void context.close().catch(()=>{});}catch{/* Closed by the browser. */}
  context=undefined;unlocked=false;
 }
 return {start,unlock,update,midnight,finalBell,firework,prepareInteractions,interactionLaunch,interactionBurst,setVisible,stop,dispose};
}
let singleton:NewYearAudioController|undefined;
/** Shared across the isolated live/admin preview remount. Use stop(lease)
 * in scene teardown; only the application-level owner calls dispose(). */
export function getNewYearAudio():NewYearAudioController {
 if(!singleton){
  const driver=createNewYearAudio();
  singleton={...driver,dispose(){driver.dispose();singleton=undefined;}};
 }
 return singleton;
}
