/** Animal cues extracted unchanged from the original Cat Cursor audio bank.
 * Load only the current animal's bank and only after interaction.
 */
const voices={
 cat:{variants:4,again:0,wait:0},
 dog:{variants:4,again:.36,wait:0},
 pug:{variants:3,again:.36,wait:0},
 dachshund:{variants:3,again:.36,wait:0},
 hamster:{variants:4,again:.30,wait:0},
 rabbit:{variants:3,again:.36,wait:.10},
} as const;

type Voice=keyof typeof voices;
type Input={volume:number;active?:()=>boolean;rng?:()=>number};
const banks=new Map<Voice,Promise<readonly string[]>>();
const decoded=new WeakMap<AudioContext,Map<string,Promise<AudioBuffer>>>();
const recent=new WeakMap<AudioContext,{voice:Voice;index:number;at:number;turn:number}>();

export function petVoice(pet:string):Voice {
 switch(pet){
  case "dog":case "pug":case "dachshund":case "hamster":case "rabbit":return pet;
  default:return "cat";
 }
}
export function petVoiceRate(pet:string){
 return pet==="orange"?.88:pet==="black"?1.06:1;
}
function getBank(voice:Voice){
 const pending=banks.get(voice);
 if(pending)return pending;
 const request=fetch(`/pet-voices/${voice}.json`,{credentials:"omit"}).then(async response=>{
  if(!response.ok)throw Error("Mascot samples unavailable");
  const data:unknown=await response.json();
  if(!Array.isArray(data)||data.length!==voices[voice].variants||
    data.some(x=>typeof x!=="string"||x.length>24_000||!x.startsWith("SUQz")||!/^[-A-Za-z0-9+/]+=*$/.test(x))){
   throw Error("Mascot sample bank did not match");
  }
  return data as string[];
 }).catch(error=>{banks.delete(voice);throw error;});
 banks.set(voice,request);
 return request;
}
export function preparePetCall(pet:string) {
 return getBank(petVoice(pet)).then(()=>undefined);
}
function sample(ctx:AudioContext,voice:Voice,index:number,bank:readonly string[]){
 const cache=decoded.get(ctx)??new Map<string,Promise<AudioBuffer>>();
 decoded.set(ctx,cache);
 const key=`${voice}:${index}`,hit=cache.get(key);
 if(hit)return hit;
 const binary=atob(bank[index]),bytes=new ArrayBuffer(binary.length),view=new Uint8Array(bytes);
 for(let i=0;i<binary.length;i++)view[i]=binary.charCodeAt(i);
 const pending=ctx.decodeAudioData(bytes).catch(error=>{cache.delete(key);throw error;});
 cache.set(key,pending);
 return pending;
}

export async function playOriginalPetCall(ctx:AudioContext,pet:string,{volume,active=()=>true,rng=Math.random}:Input) {
 if(volume<=0||ctx.state!=="running"||!active())return false;
 const voice=petVoice(pet),config=voices[voice],old=recent.get(ctx),now=ctx.currentTime;
 if(old&&old.voice===voice&&now-old.at<.5)return false;
 const omit=old?.voice===voice?old.index:-1,count=config.variants-(omit>=0?1:0);
 const draw=Math.min(count-1,Math.max(0,Math.floor(rng()*count)));
 const primary=omit>=0&&draw>=omit?draw+1:draw;
 const turn=(old?.turn??0)+1;
 recent.set(ctx,{at:now,voice,index:primary,turn});
 try{
  const bank=await getBank(voice),audio=await sample(ctx,voice,primary,bank);
  if(recent.get(ctx)?.turn!==turn||ctx.state!=="running"||!active())return false;
  const start=(sound:AudioBuffer,at:number,level=1)=>{
   const source=ctx.createBufferSource(),gain=ctx.createGain();
   source.buffer=sound;source.playbackRate.value=petVoiceRate(pet);gain.gain.value=Math.min(1,volume)*.62*level;
   source.connect(gain).connect(ctx.destination);
   source.onended=()=>{source.disconnect();gain.disconnect();};
   source.start(at);
  };
  const at=ctx.currentTime+config.wait;
  start(audio,at);
  // Keep the short double bark/squeak/thump in the source cue. Do not hold
  // the first vocalization while the second file decodes on a cold phone.
  if(config.again)void sample(ctx,voice,(primary+1)%config.variants,bank).then(next=>{
   if(recent.get(ctx)?.turn===turn&&ctx.state==="running"&&active())start(next,Math.max(ctx.currentTime,at+config.again),.8);
  }).catch(()=>{});
  return true;
 }catch{
  if(recent.get(ctx)?.turn===turn)recent.delete(ctx);
  return false;
 }
}
