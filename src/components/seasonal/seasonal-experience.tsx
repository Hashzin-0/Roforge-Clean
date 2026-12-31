"use client";
import {lazy,Suspense} from "react";
import {useSeasonalTheme,useSeasonalDateKey,finishNewYearSeason} from "@/lib/use-seasonal-theme";
import {isNewYearAudioPromptDate} from "@/lib/seasonal-audio-consent";
import {useVisualExperience} from "@/lib/use-visual-experience";
import {FireworkLightingLayer} from "./new-year-firework-lighting";

const ChristmasScene=lazy(()=>import("./christmas-scene").then(m=>({default:m.ChristmasScene})));
const NewYearScene=lazy(()=>import("./new-year-scene").then(m=>({default:m.NewYearScene})));
const AudioPrompt=lazy(()=>import("./seasonal-audio-prompt").then(m=>({default:m.SeasonalAudioPrompt})));
/** No seasonal scene or its animation code is loaded on ordinary visits. */
export function SeasonalExperience({previewRun=0,onPreviewEnd}:{previewRun?:number;onPreviewEnd?:()=>void}={}){
 const {active}=useSeasonalTheme();
 const dateKey=useSeasonalDateKey();
 const {motion,gates}=useVisualExperience();
 const animated=motion&&gates.ambientScene;
 const previewAnimated=motion&&(gates.ambientScene||previewRun>0);
 return <Suspense fallback={null}>
  {active==="christmas"&&<ChristmasScene animated={animated} interactive/>}
  {active==="newYear"&&isNewYearAudioPromptDate(dateKey)&&<AudioPrompt/>}
  {(active==="newYear"||previewRun>0)&&<FireworkLightingLayer enabled={previewRun>0?previewAnimated:animated}/>}
  {(active==="newYear"||previewRun>0)&&<div className="rf-seasonal-sky">
   <NewYearScene key={previewRun>0?"preview-"+previewRun:"live"} animated={previewRun>0?previewAnimated:animated} mode="ambient" compact
    preview={previewRun>0} onPreviewEnd={previewRun>0?onPreviewEnd:undefined} onCeremonyFinished={previewRun>0?undefined:finishNewYearSeason}/>
  </div>}
 </Suspense>;
}
