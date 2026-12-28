"use client";
import {lazy,Suspense} from "react";
import {useVisualExperience} from "@/lib/use-visual-experience";

const Visual=lazy(()=>import("./reference-atmosphere-effects").then(m=>({default:m.ReferenceAtmosphereEffects})));
export function ReferenceAtmosphere({variant}:{variant:"home"|"catalog"}){
 const {gates}=useVisualExperience();
 return gates.ambientScene?<Suspense fallback={null}><Visual variant={variant}/></Suspense>:null;
}
