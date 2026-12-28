"use client";

import {useEffect,useState} from "react";
import {Moon,Sun} from "lucide-react";
import {useVisualFeature} from "@/lib/use-visual-experience";
import {useLazyVisualModule} from "@/lib/use-lazy-visual-module";
import {readStoredTheme,THEME_COLOR,THEME_EVENT,THEME_STORAGE_KEY,type SiteTheme} from "./theme-preference";

const load=()=>import("./theme-pull-cord-effect").then(mod=>mod.ThemePullCord);
export function ThemePullCord(){
 const VisualCord=useLazyVisualModule(useVisualFeature("routeCinema"),load);
 return VisualCord?<VisualCord/>:<BasicThemeSwitch/>;
}
function BasicThemeSwitch(){
 const [theme,setTheme]=useState<SiteTheme>("dark");
 useEffect(()=>{
  const sync=()=>setTheme(readStoredTheme(document.documentElement.dataset.theme));
  sync();window.addEventListener(THEME_EVENT,sync);window.addEventListener("storage",sync);
  return()=>{window.removeEventListener(THEME_EVENT,sync);window.removeEventListener("storage",sync);};
 },[]);
 function toggle(){
  const next=readStoredTheme(document.documentElement.dataset.theme)==="dark"?"light":"dark";
  document.documentElement.dataset.theme=next;
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute("content",THEME_COLOR[next]);
  try{localStorage.setItem(THEME_STORAGE_KEY,next);}catch{/* Theme still applies for this page. */}
  setTheme(next);window.dispatchEvent(new Event(THEME_EVENT));
 }
 return <button type="button" className="rf-basic-theme-switch" onClick={toggle}
  aria-label={theme==="dark"?"Usar tema claro":"Usar tema escuro"}>
  {theme==="dark"?<Sun size={17} aria-hidden="true"/>:<Moon size={17} aria-hidden="true"/>}
 </button>;
}
