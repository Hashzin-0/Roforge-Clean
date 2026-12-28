"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {cancelThemeFracture,changeThemeWithFracture} from "./theme-fracture";
import {useThemeCord} from "./theme-cord-context";
import { PullCord } from "./vendor/pullcord/PullCord";
import { readStoredTheme, THEME_COLOR, THEME_EVENT, THEME_STORAGE_KEY, type SiteTheme } from "./theme-preference";

function setDocumentTheme(theme: SiteTheme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute("content", THEME_COLOR[theme]);
}

export function ThemePullCord() {
  const cord=useThemeCord();
  const [theme, setTheme] = useState<SiteTheme>("dark");
  const desired=useRef<SiteTheme>("dark");
  const pending=useRef<SiteTheme|null>(null);

  const holder=useRef<HTMLDivElement>(null);
  const anchor=cord?.anchor;

  useLayoutEffect(()=>{
    const container=holder.current;
    if(!container||!anchor)return;
    let frame=0;
    const measure=()=>{
      const {left,top,width}=anchor.getBoundingClientRect();
      container.style.setProperty("--pullcord-left",left+width/2+"px");
      container.style.setProperty("--rf-cord-anchor-top",top+Math.max(2,anchor.offsetHeight*.64)+"px");
    };
    const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(measure);};
    measure();const observer=new ResizeObserver(schedule);observer.observe(anchor);observer.observe(document.documentElement);
    window.addEventListener("resize",schedule);window.addEventListener("scroll",schedule,{passive:true,capture:true});
    return()=>{observer.disconnect();cancelAnimationFrame(frame);window.removeEventListener("resize",schedule);window.removeEventListener("scroll",schedule,true);container.style.removeProperty("--pullcord-left");container.style.removeProperty("--rf-cord-anchor-top");};
  },[anchor]);

  useEffect(() => {
    const sync = () => {
      let current = readStoredTheme(document.documentElement.dataset.theme);
      try { current = readStoredTheme(window.localStorage.getItem(THEME_STORAGE_KEY)); } catch {}
      desired.current=current;setDocumentTheme(current);
      setTheme(current);
    };
    sync();
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === THEME_STORAGE_KEY) sync();
    };
    const onLocalTheme = () => setTheme(readStoredTheme(document.documentElement.dataset.theme));
    window.addEventListener("storage", onStorage);
    window.addEventListener(THEME_EVENT, onLocalTheme);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(THEME_EVENT, onLocalTheme);
    };
  }, []);

  useLayoutEffect(()=>()=>{
    cancelThemeFracture();
    if(pending.current){
      const next=pending.current;pending.current=null;
      setDocumentTheme(next);
      try {window.localStorage.setItem(THEME_STORAGE_KEY,next);} catch {}
      window.dispatchEvent(new Event(THEME_EVENT));
    }
  },[]);

  const toggle = () => {
    const next=desired.current==="light"?"dark":"light";
    desired.current=next;pending.current=next;
    const grip=holder.current?.querySelector(".pullcord-knob")?.getBoundingClientRect();
    const point={x:grip?grip.left+grip.width/2:innerWidth-30,y:grip?grip.top+grip.height/2:70};
    changeThemeWithFracture(next,point,()=>{
      if(desired.current!==next)return;
      pending.current=null;
      setDocumentTheme(next);
      try { window.localStorage.setItem(THEME_STORAGE_KEY, next); } catch {}
      setTheme(next);
      window.dispatchEvent(new Event(THEME_EVENT));
    });
  };

  return <div ref={holder} className={anchor?"rf-cord-anchor-holder":undefined}><PullCord
    className="rf-theme-cord"
    ariaLabel="Tema claro"
    pulled={theme === "light"}
    onPull={toggle}
    noEntrance
    retracted={cord?.hidden}
    config={{ stretchMax: 16, stretchToggle: 11 }}
  /></div>;
}
