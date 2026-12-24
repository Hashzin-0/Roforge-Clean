"use client";
import {useEffect,useState} from "react";
import {hasWakeConsent,saveWakeConsent} from "@/lib/voice/wake-word";
import {defaultPreferences,readVisualPreferences,saveVisualPreferences} from "@/lib/visual-preferences";
export function VisualSettings(){
 const [prefs,setPrefs]=useState(defaultPreferences);
 const [consent,setConsent]=useState(false);
 const [micMessage,setMicMessage]=useState("");
 const [requesting,setRequesting]=useState(false);
 useEffect(()=>{
  const sync=()=>setConsent(hasWakeConsent());
  sync();window.addEventListener("roforge-wake-consent",sync);
  return()=>window.removeEventListener("roforge-wake-consent",sync);
 },[]);
 async function allowMicrophone(){
  if(!navigator.mediaDevices?.getUserMedia){setMicMessage("Microfone indisponível neste navegador.");return;}
  setRequesting(true);setMicMessage("");
  try{
   const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
   stream.getTracks().forEach(track=>track.stop());
   saveWakeConsent(true);setMicMessage("Permissão concedida para a ativação por voz.");
  }catch{setMicMessage("Permissão de microfone não concedida. Verifique as configurações do navegador.");}
  finally{setRequesting(false);}
 }
 useEffect(()=>{setPrefs(readVisualPreferences());},[]);
 function update(next:typeof prefs){setPrefs(next);saveVisualPreferences(next);}
 return <section><h2>Interface e feedback</h2>
  <p>Preferências salvas neste navegador.</p>
  <label className="flex items-center gap-3 my-4"><input type="checkbox" checked={prefs.motion} onChange={e=>update({...prefs,motion:e.target.checked})}/> Animações da interface</label>
  <h3>Assistente de voz</h3>
  <label className="flex items-center gap-3 my-4"><input type="checkbox" checked={prefs.wakeWord} onChange={e=>{
   if(!e.target.checked)saveWakeConsent(false);
   update({...prefs,wakeWord:e.target.checked});
  }}/> Ativar por Gui ou saudação + Gui</label>
  <p>Com sua permissão, o microfone envia áudio ao Gemini Live enquanto a escuta estiver ativa. A sessão pode consumir cota da API. A transcrição não é exibida nem salva pelo Roforge.</p>
  {prefs.wakeWord&&!consent&&<button type="button" disabled={requesting} onClick={()=>void allowMicrophone()}>{requesting?"Solicitando permissão…":"Permitir microfone para Gui"}</button>}
  {micMessage&&<p role="status">{micMessage}</p>}
  <label className="flex flex-col gap-2">Volume de feedback · {Math.round(prefs.feedbackVolume*100)}%
   <input type="range" min="0" max="1" step=".05" value={prefs.feedbackVolume} onChange={e=>update({...prefs,feedbackVolume:Number(e.target.value)})}/>
  </label>
 </section>;
}
