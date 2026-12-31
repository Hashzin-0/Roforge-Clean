"use client";
import {lazy,Suspense} from "react";
import {useSeasonalTheme} from "@/lib/use-seasonal-theme";
import {useVisualExperience} from "@/lib/use-visual-experience";

const ChristmasScene=lazy(()=>import("./christmas-scene").then(m=>({default:m.ChristmasScene})));
const NewYearScene=lazy(()=>import("./new-year-scene").then(m=>({default:m.NewYearScene})));
/** No seasonal scene or its animation code is loaded on ordinary visits. */
export function SeasonalExperience({previewRun=0,onPreviewEnd}:{previewRun?:number;onPreviewEnd?:()=>void}={}){
 const {active}=useSeasonalTheme();
 const {motion,gates}=useVisualExperience();
 const animated=motion&&gates.ambientScene;
 const previewAnimated=motion&&(gates.ambientScene||previewRun>0);
 return <Suspense fallback={null}>
  {active==="christmas"&&<ChristmasScene animated={animated} interactive/>}
  {(active==="newYear"||previewRun>0)&&<div className="rf-seasonal-sky">
   <NewYearScene key={previewRun>0?"preview-"+previewRun:"live"} animated={previewRun>0?previewAnimated:animated} mode="ambient" compact
    preview={previewRun>0} onPreviewEnd={previewRun>0?onPreviewEnd:undefined}/>
  </div>}
 </Suspense>;
}
