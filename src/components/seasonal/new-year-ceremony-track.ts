/** The owner-approved ceremony mix has its impact and first bell at 10.000s.
 * Its AudioBuffer is scheduled on the audio clock, not from a UI timeout. */
export const CEREMONY_COUNTDOWN_SECONDS=10;
export const CEREMONY_SECONDS_AFTER=19;
// Prominent peaks in the approved mix, in milliseconds after local midnight.
// The first launch is followed by its burst, not by an immediate explosion.
export const CEREMONY_BURSTS_MS=[3770,3930,7200,7380,9350,10970,13340,14100,15800] as const;
/** Map an event on the UTC timeline to the output device's audio clock.
 * getOutputTimestamp includes the render-to-device delay. The fallback
 * subtracts the browser's reported latency when available. */
export function audioStartForDelay(context:AudioContext,secondsUntil:number,monoNow=performance.now()){
 const current=context.currentTime;
 let outputNow=current;
 try{
  const stamp=context.getOutputTimestamp?.();
  if(stamp&&Number.isFinite(stamp.contextTime)&&Number.isFinite(stamp.performanceTime)&&stamp.performanceTime!>0)
   outputNow=stamp.contextTime!+(monoNow-stamp.performanceTime!)/1000;
  else{
   const latency=Math.min(.35,Math.max(0,(context.baseLatency||0)+((context as AudioContext&{outputLatency?:number}).outputLatency||0)));
   outputNow=current-latency;
  }
 }catch{/* Older Web Audio implementations expose no output timestamp. */}
 const desired=outputNow+secondsUntil;
 return {at:Math.max(current,desired),late:Math.max(0,current-desired)};
}
export interface CeremonyTrack{
 prepare():Promise<boolean>;
 activate(context:AudioContext):Promise<boolean>;
 schedule(at:number,offset:number,volume:number):boolean;
 setVolume(volume:number):void;
 stop():void;
 dispose():void;
}
export function createCeremonyTrack(fetcher:typeof fetch=fetch):CeremonyTrack{
 let bytes:Promise<ArrayBuffer|undefined>|undefined,decoded:Promise<boolean>|undefined,buffer:AudioBuffer|undefined;
 let ctx:AudioContext|undefined,source:AudioBufferSourceNode|undefined,gain:GainNode|undefined;
 let abort:AbortController|undefined,dead=false;
 const disconnect=()=>{try{source?.disconnect();}catch{/* ended */}try{gain?.disconnect();}catch{/* ended */}source=undefined;gain=undefined;};
 function stop(){
  if(source){source.onended=null;try{source.stop();}catch{/* ended */}}disconnect();
 }
 async function prepare(){
  if(dead)return false;
  if(!bytes){
   abort=new AbortController();
   bytes=Promise.resolve().then(()=>fetcher("/audio/new-year/ceremony.mp3",{signal:abort!.signal,cache:"force-cache"}))
    .then(r=>r.ok?r.arrayBuffer():undefined).catch(()=>undefined);
  }
  return Boolean(await bytes)&&!dead;
 }
 function activate(context:AudioContext){
  if(dead)return Promise.resolve(false);
  if(ctx&&ctx!==context){stop();buffer=undefined;decoded=undefined;}
  ctx=context;
  if(!decoded){
   decoded=(async()=>{
    if(!await prepare()||dead||ctx!==context)return false;
    const raw=await bytes;
    if(!raw||dead||ctx!==context)return false;
    try{const result=await context.decodeAudioData(raw.slice(0));
     if(dead||ctx!==context)return false;buffer=result;return true;
    }catch{return false;}
   })();
  }
  return decoded;
 }
 function setVolume(volume:number){
  if(!gain||!ctx)return;
  const v=Number.isFinite(volume)?Math.max(0,Math.min(1,volume)):0;
  gain.gain.cancelScheduledValues(ctx.currentTime);
  gain.gain.setTargetAtTime(v*.87,ctx.currentTime,.015);
  if(!v)stop();
 }
 function schedule(at:number,offset:number,volume:number){
  if(dead||!ctx||ctx.state!=="running"||!buffer||!Number.isFinite(at)||!Number.isFinite(offset)||offset<0||offset>=buffer.duration||volume<=0)return false;
  stop();
  const s=ctx.createBufferSource(),g=ctx.createGain();
  s.buffer=buffer;g.gain.value=Math.min(1,Math.max(0,volume))*.87;s.connect(g);g.connect(ctx.destination);
  source=s;gain=g;s.onended=()=>{if(source===s)disconnect();};
  try{s.start(Math.max(ctx.currentTime,at),offset);return true;}catch{disconnect();return false;}
 }
 function dispose(){if(dead)return;dead=true;stop();abort?.abort();buffer=undefined;bytes=undefined;decoded=undefined;ctx=undefined;}
 return {prepare,activate,schedule,setVolume,stop,dispose};
}
