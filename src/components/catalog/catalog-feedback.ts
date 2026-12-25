import {readVisualPreferences} from "@/lib/visual-preferences";
export function skillSoundEnabled(){
 try{return localStorage.getItem("roforge:skill-detail-sound")!=="0";}catch{return false;}
}
let audio:AudioContext|undefined;
/** Short feedback following a user gesture. Browsers may disable audio playback. */
export function playCatalogFeedback(kind:"open"|"back"|"next"|"hype"|"hover"|"travel"|"lock"){
 if(typeof window==="undefined"||document.documentElement.dataset.motion==="off"||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
 try{
  const skill=location.pathname.startsWith("/catalogo/skill/");
  const previewStep=kind==="travel"||kind==="lock";
  const volume=skill||previewStep?readVisualPreferences().feedbackVolume:1;
  if(!volume||(skill&&!skillSoundEnabled()))return;
  audio??=new AudioContext();
  if(audio.state==="suspended")void audio.resume().catch(()=>{});
  if(previewStep){
   const context=audio,now=context.currentTime;
   const strike=(wave:OscillatorType,from:number,to:number,delay:number,duration:number,level:number)=>{
    const at=now+delay,osc=context.createOscillator(),gain=context.createGain();
    osc.type=wave;osc.frequency.setValueAtTime(from,at);osc.frequency.exponentialRampToValueAtTime(to,at+duration);
    gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(Math.max(.00011,level*volume),at+.009);
    gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
    osc.connect(gain);gain.connect(context.destination);osc.start(at);osc.stop(at+duration);
    osc.onended=()=>{osc.disconnect();gain.disconnect();};
   };
   if(kind==="travel"){
    strike("triangle",380,108,.0,.15,.020);
    strike("sine",1030,200,.025,.12,.008);
   }else{
    strike("sine",154,62,0,.18,.024);
    strike("triangle",710,430,.012,.11,.012);
    strike("sine",1350,880,.046,.12,.006);
   }
   return;
  }
  const t=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain();
  const pitch={open:520,back:350,next:460,hype:620,hover:760}[kind];
  osc.type="sine";osc.frequency.setValueAtTime(pitch,t);
  osc.frequency.exponentialRampToValueAtTime(pitch*1.18,t+.055);
  gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(Math.max(.00011,(kind==="hover"?.002:.012)*volume),t+.012);
  gain.gain.exponentialRampToValueAtTime(.0001,t+.085);
  osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+.09);
  osc.onended=()=>{osc.disconnect();gain.disconnect();};
 }catch{/* Audio is optional when unavailable. */}
}
