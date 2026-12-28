"use client";
import type {ReactNode} from "react";
import {useVisualFeature} from "@/lib/use-visual-experience";
import {useLazyVisualModule} from "@/lib/use-lazy-visual-module";
const loadCurtain=()=>import("./page-curtain-effects").then(mod=>mod.PageCurtainEffects);
export function PageTransition({children}:{children:ReactNode}){
 const Curtain=useLazyVisualModule(useVisualFeature("routeCinema"),loadCurtain);
 return <>{children}{Curtain&&<Curtain/>}</>;
}
