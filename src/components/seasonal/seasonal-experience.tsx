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
export function SeasonalExperience({previewActive=false}:{previewActive?:boolean}={}){
 const {active}=useSeasonalTheme();
 const dateKey=useSeasonalDateKey();
 const {motion,gates}=useVisualExperience();
 const animated=motion&&gates.ambientScene;
 return <Suspense fallback={null}>
  {active==="christmas"&&<ChristmasScene animated={animated} interactive/>}
  {active==="newYear"&&isNewYearAudioPromptDate(dateKey)&&<AudioPrompt/>}
  {(active==="newYear"||previewActive)&&<FireworkLightingLayer enabled={previewActive?motion:animated}/>}
  {active==="newYear"&&!previewActive&&<div className="rf-seasonal-sky">
   <NewYearScene animated={animated} mode="ambient" compact onCeremonyFinished={finishNewYearSeason}/>
  </div>}
 </Suspense>;
}
