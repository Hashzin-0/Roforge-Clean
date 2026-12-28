"use client";

import {useLayoutEffect} from "react";
import {useVisualExperience} from "@/lib/use-visual-experience";

export function VisualPreferences(){
 const {preferences,motion,hydrated,gates}=useVisualExperience();
 useLayoutEffect(()=>{
  if(!hydrated)return;
  document.documentElement.dataset.visualMode=preferences.mode;
  document.documentElement.dataset.motion=motion?"on":"off";
  document.documentElement.dataset.visualCardDepth=gates.cardDepth?"on":"off";
  document.documentElement.dataset.visualCardFeedback=gates.cardFeedback?"on":"off";
 },[motion,preferences.mode,hydrated,gates.cardDepth,gates.cardFeedback]);
 return null;
}
