"use client";
import {lazy,Suspense} from "react";
import {useVisualExperience} from "@/lib/use-visual-experience";

const Visual=lazy(()=>import("./section-title-effects").then(m=>({default:m.SectionTitleEffects})));
export function SectionTitle({children}:{children:string}){
 const {preferences,gates}=useVisualExperience();
 const simple=<span>{children}</span>;
 if(!gates.textEffects||(preferences.mode!=="full"&&preferences.overrides.textEffects!==true))return simple;
 return <Suspense fallback={simple}><Visual>{children}</Visual></Suspense>;
}
