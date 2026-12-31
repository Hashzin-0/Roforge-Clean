"use client";

import {setSeasonalAudioConsent,useSeasonalAudioConsent} from "@/lib/seasonal-audio-consent";

export function SeasonalAudioSetting({active}:{active:boolean}){
 const consent=useSeasonalAudioConsent();
 return <>
  <label className="profile-setting-switch">
   <span>Permitir sons de Ano Novo</span>
   <input type="checkbox" role="switch" checked={consent==="allowed"} onChange={e=>{
    const allowed=e.target.checked;setSeasonalAudioConsent(allowed?"allowed":"denied");
    if(allowed&&active){
     const event=e.nativeEvent;
     void import("./new-year-audio").then(({getNewYearAudio})=>getNewYearAudio().unlock(event)).catch(()=>{});
    }
   }}/>
  </label>
  <p>Inclui sinos, contagem e fogos do toque. A escolha fica neste navegador e pode ser revogada a qualquer momento.</p>
 </>;
}
