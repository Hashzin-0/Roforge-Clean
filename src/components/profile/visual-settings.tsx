"use client";
import type {CSSProperties} from "react";
import {Film,Mic,Volume2,MousePointer2} from "lucide-react";
import {useEffect,useState} from "react";
import {hasWakeConsent,saveWakeConsent} from "@/lib/voice/wake-word";
import {cursorPets,type CursorPet,defaultPreferences,readVisualPreferences,saveVisualPreferences} from "@/lib/visual-preferences";
const petLabels:Record<CursorPet,string>={off:"Desativado",black:"Gato preto",orange:"Gato laranja",dog:"Cachorro",pug:"Pug",dachshund:"Dachshund",hamster:"Hamster",rabbit:"Coelho"};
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
 return <section className="profile-preferences">
  <header><span className="profile-kicker">Preferências locais</span><h2>Interface e feedback</h2><p>Preferências salvas neste navegador.</p></header>
  <div className="profile-preferences-grid">
   <section className="profile-setting-card"><Film size={22} aria-hidden="true"/><h3>Movimento da interface</h3><p>Ative as transições, revelações e os efeitos de interação do Roforge.</p>
    <label className="profile-setting-switch"><span>Animações da interface</span><input type="checkbox" role="switch" checked={prefs.motion} onChange={e=>update({...prefs,motion:e.target.checked})}/></label>
   </section>
   <section className="profile-setting-card"><MousePointer2 size={22} aria-hidden="true"/><h3>Efeito de cursor</h3>
    <p>Escolha um mascote animado que acompanha o cursor ou o toque neste navegador.</p>
    <label className="profile-volume"><span>Mascote</span>
     <select value={prefs.cursorPet} onChange={e=>update({...prefs,cursorPet:e.target.value as CursorPet})}>
      {cursorPets.map(pet=><option key={pet} value={pet}>{petLabels[pet]}</option>)}
     </select>
    </label>
    <p>O efeito respeita a preferência de movimento reduzido do sistema e das animações da interface.</p>
   </section>
   <section className="profile-setting-card"><Volume2 size={22} aria-hidden="true"/><h3>Volume de feedback</h3>
    <label className="profile-volume" style={{"--volume":Math.round(prefs.feedbackVolume*100)+"%"} as CSSProperties}><span>Intensidade <output>{Math.round(prefs.feedbackVolume*100)}%</output></span>
     <input aria-label="Volume de feedback" type="range" min="0" max="1" step=".05" value={prefs.feedbackVolume} onChange={e=>update({...prefs,feedbackVolume:Number(e.target.value)})}/></label>
   </section>
   <section className="profile-setting-card profile-voice-card"><Mic size={22} aria-hidden="true"/><h3>Assistente de voz</h3>
    <label className="profile-setting-switch"><span>Ativar por Gui ou saudação + Gui</span><input type="checkbox" role="switch" checked={prefs.wakeWord} onChange={e=>{
     if(!e.target.checked)saveWakeConsent(false);
     update({...prefs,wakeWord:e.target.checked});
    }}/></label>
    <p>Com sua permissão, o microfone envia áudio ao Gemini Live enquanto a escuta estiver ativa. A sessão pode consumir cota da API. A transcrição não é exibida nem salva pelo Roforge.</p>
    {prefs.wakeWord&&!consent&&<button className="profile-action" type="button" disabled={requesting} onClick={()=>void allowMicrophone()}>{requesting?"Solicitando permissão…":"Permitir microfone para Gui"}</button>}
    {micMessage&&<p role="status">{micMessage}</p>}
   </section>
  </div>
 </section>;
}
