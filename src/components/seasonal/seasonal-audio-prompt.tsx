"use client";

import {Volume2} from "lucide-react";
import Link from "next/link";
import {setSeasonalAudioConsent,useSeasonalAudioConsent} from "@/lib/seasonal-audio-consent";
import {getNewYearAudio} from "./new-year-audio";
import styles from "./seasonal-audio-prompt.module.css";

/** Non-modal: the scene stays usable and no sound plays until an explicit
 * choice. Rejecting is remembered; the choice can be changed in settings. */
export function SeasonalAudioPrompt(){
 const consent=useSeasonalAudioConsent();
 if(consent!=="unset")return null;
 return <section className={styles.prompt} role="dialog" aria-modal="false" aria-labelledby="seasonal-audio-title" aria-describedby="seasonal-audio-description">
  <div className={styles.heading}><Volume2 size={19} aria-hidden="true"/><h2 id="seasonal-audio-title">Som da virada</h2></div>
  <p id="seasonal-audio-description">Quer ouvir a contagem, os sinos e os fogos de Ano Novo? Você pode mudar isso nas configurações.</p>
  <div className={styles.actions}>
   <button type="button" className={styles.allow} onClick={e=>{
    setSeasonalAudioConsent("allowed");
    void getNewYearAudio().unlock(e.nativeEvent);
   }}>Permitir som</button>
   <button type="button" onClick={()=>setSeasonalAudioConsent("denied")}>Manter sem som</button>
  </div>
  <Link href="/legal?tab=termos">Sobre os sons nos termos de uso</Link>
 </section>;
}
