"use client";
import {lazy,Suspense} from "react";
import {useVisualExperience} from "@/lib/use-visual-experience";
import {ElasticLabel} from "./elastic-label";

const Visual=lazy(()=>import("./section-title-effects").then(m=>({default:m.SectionTitleEffects})));
export function SectionTitle({children,elastic=false}:{children:string;elastic?:boolean}){
 const {preferences,gates}=useVisualExperience();
 const simple=elastic?<ElasticLabel heading>{children}</ElasticLabel>:<span>{children}</span>;
 if(!gates.textEffects||(preferences.mode!=="full"&&preferences.overrides.textEffects!==true))return simple;
 return <Suspense fallback={simple}><Visual elastic={elastic}>{children}</Visual></Suspense>;
}
