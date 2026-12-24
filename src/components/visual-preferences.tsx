"use client";
import {useEffect} from "react";
import {readVisualPreferences} from "@/lib/visual-preferences";
export function VisualPreferences(){
 useEffect(()=>{
  const apply=()=>{document.documentElement.dataset.motion=readVisualPreferences().motion?"on":"off";};
  apply();window.addEventListener("roforge-visual-preferences",apply);window.addEventListener("storage",apply);
  return()=>{window.removeEventListener("roforge-visual-preferences",apply);window.removeEventListener("storage",apply);delete document.documentElement.dataset.motion;};
 },[]);
 return null;
}
