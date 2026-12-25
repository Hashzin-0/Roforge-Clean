"use client";
import {useEffect} from "react";
import {readVisualPreferences} from "@/lib/visual-preferences";

let context:AudioContext|undefined, impulse:AudioBuffer|undefined;
function impact(strong:boolean){
 if(typeof window==="undefined"||document.documentElement.dataset.motion==="off"||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
 try{
  const volume=readVisualPreferences().feedbackVolume;if(!volume)return;
  context??=new AudioContext();const a=context;if(a.state==="suspended")void a.resume().catch(()=>{});
  if(!impulse||impulse.sampleRate!==a.sampleRate){
   impulse=a.createBuffer(2,Math.floor(a.sampleRate*.65),a.sampleRate);
   for(let ch=0;ch<2;ch++){const data=impulse.getChannelData(ch);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/data.length,3);}
  }
  const t=a.currentTime,master=a.createGain(),reverb=a.createConvolver(),wet=a.createGain();
  master.gain.value=volume*(strong?.065:.018);reverb.buffer=impulse;wet.gain.value=.38;
  master.connect(a.destination);master.connect(reverb);reverb.connect(wet);wet.connect(a.destination);
  [740,1107,1763,2371].forEach((frequency,i)=>{
   const osc=a.createOscillator(),gain=a.createGain();osc.type="sine";osc.frequency.setValueAtTime(frequency,t);osc.frequency.exponentialRampToValueAtTime(frequency*.92,t+.12);
   gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(1/(i+2),t+.006);gain.gain.exponentialRampToValueAtTime(.0001,t+.12+i*.025);
   osc.connect(gain);gain.connect(master);osc.start(t);osc.stop(t+.23);
  });
  window.setTimeout(()=>{master.disconnect();reverb.disconnect();wet.disconnect();},1100);
 }catch{/* Audio is optional. */}
}
export function ProfileInteractions(){
 useEffect(()=>{
  let last=0;
  const target=(e:Event)=>e.target instanceof Element&&!e.target.closest(".rf-showcase-card")?e.target.closest<HTMLElement>(".profile-page-shell button,.profile-page-shell a,.profile-page-shell input,.profile-page-shell select,.profile-page-shell summary"):null;
  const enabled=()=>document.documentElement.dataset.motion!=="off"&&!matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hover=(e:PointerEvent)=>{const el=target(e);if(!el||e.pointerType!=="mouse"||el.contains(e.relatedTarget as Node|null)||!enabled())return;
   if(Date.now()-last>160){impact(false);last=Date.now();}};
  const move=(e:PointerEvent)=>{const el=target(e);if(!el||!enabled())return;
   const r=el.getBoundingClientRect();if(!r.width||!r.height)return;el.style.setProperty("--profile-x",((e.clientX-r.left)/r.width*100)+"%");el.style.setProperty("--profile-y",((e.clientY-r.top)/r.height*100)+"%");};
  const down=(e:PointerEvent)=>{const el=target(e);if(!el)return;impact(true);
   if(enabled()){el.classList.remove("profile-impact");void el.offsetWidth;el.classList.add("profile-impact");}};
  const click=(e:MouseEvent)=>{if(e.detail===0&&target(e))impact(true);};
  document.addEventListener("pointerover",hover);document.addEventListener("pointermove",move);document.addEventListener("pointerdown",down);document.addEventListener("click",click);
  return()=>{document.removeEventListener("pointerover",hover);document.removeEventListener("pointermove",move);document.removeEventListener("pointerdown",down);document.removeEventListener("click",click);};
 },[]);
 return null;
}
