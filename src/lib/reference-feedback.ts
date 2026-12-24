import {readVisualPreferences} from "@/lib/visual-preferences";

let audio:AudioContext|undefined;
/** Short, quiet feedback, controlled by the interface preferences. */
export function referenceFeedback(kind:"select"|"reset"|"paint"|"footer"){
 const prefs=readVisualPreferences();
 if(!prefs.feedbackVolume)return;
 try{
  if(typeof navigator.vibrate==="function"&&matchMedia("(pointer: coarse)").matches){
   navigator.vibrate(kind==="reset"?[10,30,10]:8);
  }
  const Ctx=window.AudioContext;
  if(!Ctx)return;
  audio??=new Ctx();
  const context=audio;
  if(context.state==="suspended")void context.resume().catch(()=>{});
  const now=context.currentTime;
  const notes=kind==="reset"?[620,420,780]:kind==="footer"?[350,520,740]:kind==="paint"?[460,690]:[520];
  notes.forEach((hz,i)=>{
   const oscillator=context.createOscillator(),gain=context.createGain(),at=now+i*.045;
   oscillator.type="sine";oscillator.frequency.setValueAtTime(hz,at);
   oscillator.frequency.exponentialRampToValueAtTime(hz*.83,at+.14);
   gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.014*prefs.feedbackVolume,at+.012);
   gain.gain.exponentialRampToValueAtTime(.0001,at+.16);
   oscillator.connect(gain);gain.connect(context.destination);oscillator.start(at);oscillator.stop(at+.17);
   oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();};
  });
 }catch{/* Audio and vibration are optional on this device. */}
}
export function referenceMotion(){
 return typeof window!=="undefined"&&readVisualPreferences().motion&&!matchMedia("(prefers-reduced-motion: reduce)").matches;
}
