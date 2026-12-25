"use client";

import {VOICE_DEV_KEY,VOICE_DEV_PING_KEY,voiceDevMode,type VoiceDevMode} from "./dev-mode";

export type VoiceDevPreferences={mode:VoiceDevMode;ping:boolean};
export const VOICE_DEV_CHANGE="roforge/voice-dev-preferences";
export const VOICE_DEV_SESSION_CHANGE="roforge/voice-dev-session";
export const VOICE_DEV_RECONNECT="roforge/voice-dev-reconnect";
export const defaultDevPreferences:VoiceDevPreferences={mode:"normal",ping:false};
export type VoiceDevConnection={pending:boolean;canReconnect:boolean};
let memory:VoiceDevPreferences|undefined;
let connection:VoiceDevConnection={pending:false,canReconnect:false};

export function normalizeVoiceDevPreferences(mode:unknown,ping:unknown):VoiceDevPreferences {
 const selected=voiceDevMode(mode)??"normal";
 return {mode:selected,ping:selected!=="normal"&&ping===true};
}

export function readVoiceDevPreferences():VoiceDevPreferences {
 if(memory)return memory;
 try{return normalizeVoiceDevPreferences(window.localStorage.getItem(VOICE_DEV_KEY),window.localStorage.getItem(VOICE_DEV_PING_KEY)==="yes");}
 catch{return defaultDevPreferences;}
}

export function writeVoiceDevPreferences(mode:VoiceDevMode,ping:boolean) {
 memory=normalizeVoiceDevPreferences(mode,ping);
 try{
  window.localStorage.setItem(VOICE_DEV_KEY,memory.mode);
  window.localStorage.setItem(VOICE_DEV_PING_KEY,memory.ping?"yes":"no");
 }catch{/* Keep this tab functional without persistent storage. */}
 window.dispatchEvent(new Event(VOICE_DEV_CHANGE));
 return memory;
}

export function subscribeVoiceDevPreferences(listener:()=>void){
 const onStorage=(event:StorageEvent)=>{
  if(event.key===null||event.key===VOICE_DEV_KEY||event.key===VOICE_DEV_PING_KEY){memory=undefined;listener();}
 };
 window.addEventListener(VOICE_DEV_CHANGE,listener);
 window.addEventListener("storage",onStorage);
 return()=>{window.removeEventListener(VOICE_DEV_CHANGE,listener);window.removeEventListener("storage",onStorage);};
}

export function setVoiceDevConnection(next:VoiceDevConnection) {
 if(connection.pending===next.pending&&connection.canReconnect===next.canReconnect)return;
 connection=next;
 window.dispatchEvent(new Event(VOICE_DEV_SESSION_CHANGE));
}

export const readVoiceDevConnection=()=>connection;
