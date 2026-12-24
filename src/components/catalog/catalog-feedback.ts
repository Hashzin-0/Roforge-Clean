import {readVisualPreferences} from "@/lib/visual-preferences";
export function skillSoundEnabled(){
 try{return localStorage.getItem("roforge:skill-detail-sound")!=="0";}catch{return false;}
}
let audio:AudioContext|undefined;
/** Short feedback following a user gesture. Browsers may disable audio playback. */
export function playCatalogFeedback(kind:"open"|"back"|"next"|"hype"|"hover"){
 if(typeof window==="undefined"||document.documentElement.dataset.motion==="off"||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
 try{
  const skill=location.pathname.startsWith("/catalogo/skill/");
  const volume=skill?readVisualPreferences().feedbackVolume:1;
  if(!volume||(skill&&!skillSoundEnabled()))return;
  audio??=new AudioContext();
  if(audio.state==="suspended")void audio.resume();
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
