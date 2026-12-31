"use client";
import {lazy,Suspense} from "react";
import {useSeasonalTheme} from "@/lib/use-seasonal-theme";
import {useVisualExperience} from "@/lib/use-visual-experience";

const ChristmasScene=lazy(()=>import("./christmas-scene").then(m=>({default:m.ChristmasScene})));
const NewYearScene=lazy(()=>import("./new-year-scene").then(m=>({default:m.NewYearScene})));
/** No seasonal scene or its animation code is loaded on ordinary visits. */
export function SeasonalExperience(){
 const {active}=useSeasonalTheme();
 const {motion,gates}=useVisualExperience();
 if(!active)return null;
 const animated=motion&&gates.ambientScene;
 return <Suspense fallback={null}>
  {active==="christmas"?<ChristmasScene animated={animated} interactive/>:<div className="rf-seasonal-sky"><NewYearScene animated={animated} mode="ambient" compact/></div>}
 </Suspense>;
}
