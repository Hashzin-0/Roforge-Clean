"use client";
import {Sparkles} from "lucide-react";
import {setSeasonalAutomatic,setSeasonalSelection,useSeasonalTheme} from "@/lib/use-seasonal-theme";
import type {SeasonalSelection} from "@/lib/seasonal-theme";
import {SeasonalAudioSetting} from "./seasonal-audio-setting";

export function SeasonalSettings(){
 const {preferences,active,source}=useSeasonalTheme();
 return <section className="profile-setting-card rf-seasonal-settings">
  <Sparkles size={22} aria-hidden="true"/><h3>Experiências sazonais</h3>
  <label className="profile-setting-switch">
   <span>Ativar automaticamente na data comemorativa</span>
   <input type="checkbox" role="switch" checked={preferences.automatic} onChange={e=>setSeasonalAutomatic(e.target.checked)}/>
  </label>
  <p>Natal em 24 e 25 de dezembro. Ano Novo em 31 de dezembro e 1º de janeiro, no horário local.</p>
  <label className="profile-volume"><span>Experiência</span>
   <select aria-label="Experiência" value={preferences.selection} onChange={e=>setSeasonalSelection(e.target.value as SeasonalSelection)}>
    <option value="auto">Seguir a configuração automática</option>
    <option value="off">Sempre desativada</option>
    <option value="christmas">Natal (manual)</option>
    <option value="newYear">Ano Novo (manual)</option>
   </select>
  </label>
  <SeasonalAudioSetting active={active==="newYear"}/>
  <p>A escolha manual ou “Sempre desativada” tem prioridade sobre o calendário.</p>
  <p role="status">{active?`${active==="christmas"?"Natal":"Ano Novo"} ativo ${source==="automatic"?"pela data":"manualmente"}.`:"Nenhuma experiência sazonal ativa."}</p>
 </section>;
}
