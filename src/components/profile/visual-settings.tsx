"use client";
import type {CSSProperties} from "react";
import {Film,Mic,Volume2,MousePointer2,SlidersHorizontal} from "lucide-react";
import {useEffect,useState} from "react";
import {hasWakeConsent,saveWakeConsent,isWakeSessionArmed,setWakeSessionArmed} from "@/lib/voice/wake-word";
import {cursorPets,type CursorPet,defaultPreferences,readStoredCursorPet,readVisualPreferences,saveVisualPreferences,setStoredCursorPet} from "@/lib/visual-preferences";
import {saveVisualExperience,setVisualMode,setVisualOverride,useVisualExperience} from "@/lib/use-visual-experience";
import {visualModes,type VisualFeature} from "@/lib/visual-experience";
import "./visual-settings.css";
import {SeasonalSettings} from "@/components/seasonal/seasonal-settings";
const labels={light:"Leve",balanced:"Equilibrado",full:"Completo"} as const;
const summaries={
 light:"Transições breves, sem cenas ou efeitos pesados por padrão.",
 balanced:"Texto e profundidade interativos, sem shaders e cenas contínuas por padrão.",
 full:"Todos os efeitos, inclusive partículas, revelações de imagem e mascote.",
} as const;
const custom:ReadonlyArray<readonly [VisualFeature,string]>=[
 ["ambientScene","Cena e atmosfera 3D"],["textEffects","Animações especiais de texto"],
 ["imageShaders","Sweep Gradient no carregamento"],["cardDepth","Profundidade dos cards"],
 ["cardFeedback","Efeitos cinematográficos dos cards"],["liquidFooter","Ondas no rodapé"],
 ["metricSpectacle","Efeitos de energia nos indicadores"],["routeCinema","Transições cinematográficas entre páginas"],
];
const petLabels:Record<CursorPet,string>={off:"Desativado",black:"Gato preto",orange:"Gato laranja",dog:"Cachorro",pug:"Pug",dachshund:"Dachshund",hamster:"Hamster",rabbit:"Coelho"};
export function VisualSettings({visualOnly=false}:{visualOnly?:boolean}={}){
 const {preferences,motion,cursorChoice,cursorUsesLegacy,hydrated}=useVisualExperience();
 const actualPet=hydrated?readStoredCursorPet():undefined;
 const petOption=preferences.overrides.cursor===false?"off":preferences.overrides.cursor===true?cursorChoice:
  cursorUsesLegacy?actualPet??"automatic":"automatic";
 function choosePet(value:string){
  if(value==="automatic"){setStoredCursorPet(undefined);setVisualOverride("cursor",undefined);return;}
  if(cursorPets.includes(value as CursorPet)){
   setStoredCursorPet(value as CursorPet);setVisualOverride("cursor",value!=="off");
  }
 }
 function resetOverrides(){
  setStoredCursorPet(undefined);
  saveVisualExperience({...preferences,overrides:{}});
 }
 const [prefs,setPrefs]=useState(defaultPreferences);
 const [consent,setConsent]=useState(false);
 const [wakeArmed,setWakeArmed]=useState(false);
 const [micMessage,setMicMessage]=useState("");
 const [requesting,setRequesting]=useState(false);
 useEffect(()=>{
  if(visualOnly)return;
  const sync=()=>{setConsent(hasWakeConsent());setWakeArmed(isWakeSessionArmed());};
  sync();window.addEventListener("roforge-wake-consent",sync);window.addEventListener("roforge-wake-session",sync);
  return()=>{window.removeEventListener("roforge-wake-consent",sync);window.removeEventListener("roforge-wake-session",sync);};
 },[visualOnly]);
 async function allowMicrophone(){
  if(!navigator.mediaDevices?.getUserMedia){setMicMessage("Microfone indisponível neste navegador.");return;}
  setRequesting(true);setMicMessage("");
  try{
   const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
   stream.getTracks().forEach(track=>track.stop());
   saveWakeConsent(true);setWakeSessionArmed(true);setMicMessage("Escuta ativada nesta visita.");
  }catch{setMicMessage("Permissão de microfone não concedida. Verifique as configurações do navegador.");}
  finally{setRequesting(false);}
 }
 useEffect(()=>{setPrefs(readVisualPreferences());},[]);
 function update(next:typeof prefs){setPrefs(next);saveVisualPreferences(next,{preserveCursor:true});}
 return <section className="profile-preferences">
  <header><span className="profile-kicker">Preferências locais</span><h2>Interface e feedback</h2><p>Preferências salvas neste navegador.</p></header>
  <div className="profile-preferences-grid">
   <section className="profile-setting-card rf-visual-modes"><SlidersHorizontal size={22} aria-hidden="true"/>
    <h3>Modo visual</h3>
    <fieldset><legend className="sr-only">Modo visual do Roforge</legend>
     {visualModes.map(mode=><label className="rf-visual-mode" key={mode}>
       <input type="radio" name="rf-visual-mode" value={mode} checked={preferences.mode===mode} disabled={!hydrated}
        onChange={()=>setVisualMode(mode)}/><span><strong>{labels[mode]}</strong><small>{summaries[mode]}</small></span>
     </label>)}
    </fieldset>
    <details className="rf-visual-custom">
     <summary>Personalizar efeitos deste navegador</summary>
     {custom.map(([feature,label])=><label key={feature}><span>{label}</span>
      <select value={preferences.overrides[feature]===undefined?"preset":preferences.overrides[feature]?"on":"off"}
       onChange={event=>setVisualOverride(feature,event.target.value==="preset"?undefined:event.target.value==="on")}>
        <option value="preset">Padrão do modo</option><option value="on">Ativado</option><option value="off">Desativado</option>
      </select>
     </label>)}
     <button type="button" className="profile-action" onClick={resetOverrides}>Usar os padrões deste modo</button>
    </details>
    {preferences.mode==="light"&&<div className="rf-visual-reload">
      <p>O modo Leve já está ativo. Recarregue se quiser reiniciar a página sem o código de efeitos que já foi carregado.</p>
      <button type="button" className="profile-action" onClick={()=>window.location.reload()}>Carregar agora no modo Leve</button>
    </div>}
   </section>
   <SeasonalSettings/>
   <section className="profile-setting-card"><Film size={22} aria-hidden="true"/><h3>Movimento da interface</h3><p>Ative as transições, revelações e os efeitos de interação do Roforge.</p>
    <label className="profile-setting-switch"><span>Animações da interface</span><input type="checkbox" role="switch" checked={prefs.motion} onChange={e=>update({...prefs,motion:e.target.checked})}/></label>
   </section>
   <section className="profile-setting-card"><MousePointer2 size={22} aria-hidden="true"/><h3>Efeito de cursor</h3>
    <p>Escolha um mascote animado que acompanha o cursor ou o toque neste navegador.</p>
    <label className="profile-volume"><span>Mascote</span>
     <select value={petOption} onChange={e=>choosePet(e.target.value)}>
      <option value="automatic">Padrão do modo</option>
      {cursorPets.map(pet=><option key={pet} value={pet}>{petLabels[pet]}</option>)}
     </select>
    </label>
    <p>{motion?"Escolha um mascote para este modo, ou use o padrão.":"O mascote está suspenso pela configuração de movimento."}</p>
   </section>
   {!visualOnly&&<><section className="profile-setting-card"><Volume2 size={22} aria-hidden="true"/><h3>Volume de feedback</h3>
    <label className="profile-volume" style={{"--volume":Math.round(prefs.feedbackVolume*100)+"%"} as CSSProperties}><span>Intensidade <output>{Math.round(prefs.feedbackVolume*100)}%</output></span>
     <input aria-label="Volume de feedback" type="range" min="0" max="1" step=".05" value={prefs.feedbackVolume} onChange={e=>update({...prefs,feedbackVolume:Number(e.target.value)})}/></label>
   </section>
   <section className="profile-setting-card profile-voice-card"><Mic size={22} aria-hidden="true"/><h3>Assistente de voz</h3>
    <label className="profile-setting-switch"><span>Ativar por Gui ou saudação + Gui</span><input type="checkbox" role="switch" checked={prefs.wakeWord} onChange={e=>{
     if(!e.target.checked)saveWakeConsent(false);
     update({...prefs,wakeWord:e.target.checked});
    }}/></label>
    <p>A escuta não inicia ao entrar ou atualizar. Se você a ativar nesta visita, o microfone envia áudio ao Gemini Live enquanto estiver ativo e pode consumir cota da API. A transcrição não é exibida nem salva pelo Roforge.</p>
    {prefs.wakeWord&&!consent&&<button className="profile-action" type="button" disabled={requesting} onClick={()=>void allowMicrophone()}>{requesting?"Solicitando permissão…":"Permitir microfone para Gui"}</button>}
    {prefs.wakeWord&&consent&&<button className="profile-action" type="button" onClick={()=>setWakeSessionArmed(!wakeArmed)}>{wakeArmed?"Desativar escuta nesta visita":"Ativar escuta nesta visita"}</button>}
    {micMessage&&<p role="status">{micMessage}</p>}
   </section></>}
  </div>
 </section>;
}
