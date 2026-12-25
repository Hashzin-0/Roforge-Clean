"use client";

import {useEffect,useId,useState} from "react";
import {Code2} from "lucide-react";
import {voiceDevMode} from "@/lib/voice/dev-mode";
import {defaultDevPreferences,readVoiceDevConnection,readVoiceDevPreferences,subscribeVoiceDevPreferences,VOICE_DEV_RECONNECT,VOICE_DEV_SESSION_CHANGE,writeVoiceDevPreferences} from "@/lib/voice/dev-preferences";

export function ProfileVoiceDev(){
 const selectId=useId();
 const [prefs,setPrefs]=useState(defaultDevPreferences);
 const [connection,setConnection]=useState({pending:false,canReconnect:false});
 useEffect(()=>{
  const update=()=>setPrefs(readVoiceDevPreferences());
  const updateConnection=()=>setConnection(readVoiceDevConnection());
  const dispose=subscribeVoiceDevPreferences(update);
  window.addEventListener(VOICE_DEV_SESSION_CHANGE,updateConnection);
  update();updateConnection();
  return()=>{dispose();window.removeEventListener(VOICE_DEV_SESSION_CHANGE,updateConnection);};
 },[]);
 return <fieldset className="roforge-profile-voice-dev">
  <legend><Code2 size={16} aria-hidden="true"/> Assistente de voz</legend>
  <label htmlFor={selectId}>Modo /dev</label>
  <select id={selectId} value={prefs.mode} onChange={event=>{
   const mode=voiceDevMode(event.target.value);
   if(mode)setPrefs(writeVoiceDevPreferences(mode,prefs.ping));
  }}>
   <option value="normal">Normal</option><option value="medium">Dev · Medium</option><option value="max">Dev · Max</option>
  </select>
  {prefs.mode!=="normal"&&<label className="roforge-profile-voice-ping">
   <input type="checkbox" checked={prefs.ping} onChange={event=>setPrefs(writeVoiceDevPreferences(prefs.mode,event.target.checked))}/> Feedback por bips
  </label>}
  <small>{prefs.ping?"Bips para sucesso e falha. Pergunte pelo andamento ou pelo motivo do erro.":prefs.mode==="max"?"Sem narração. Só avisa ao concluir tarefas longas.":prefs.mode==="medium"?"Respostas curtas e poucos avisos.":"Conversa por voz padrão."}</small>
  {connection.pending&&<small>O áudio muda agora. O esforço e a escuta do Ping mudam na próxima conexão.</small>}
  {connection.canReconnect&&<button type="button" onClick={()=>window.dispatchEvent(new Event(VOICE_DEV_RECONNECT))}>Aplicar na conexão</button>}
 </fieldset>;
}
