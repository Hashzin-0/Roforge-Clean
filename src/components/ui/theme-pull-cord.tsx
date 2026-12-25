"use client";

import { useEffect, useState } from "react";
import { PullCord } from "./vendor/pullcord/PullCord";
import { readStoredTheme, THEME_COLOR, THEME_EVENT, THEME_STORAGE_KEY, type SiteTheme } from "./theme-preference";

function setDocumentTheme(theme: SiteTheme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute("content", THEME_COLOR[theme]);
}

export function ThemePullCord() {
  const [theme, setTheme] = useState<SiteTheme>("dark");

  useEffect(() => {
    const sync = () => {
      let current = readStoredTheme(document.documentElement.dataset.theme);
      try { current = readStoredTheme(window.localStorage.getItem(THEME_STORAGE_KEY)); } catch {}
      setDocumentTheme(current);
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

  const toggle = () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    setDocumentTheme(next);
    try { window.localStorage.setItem(THEME_STORAGE_KEY, next); } catch {}
    setTheme(next);
    window.dispatchEvent(new Event(THEME_EVENT));
  };

  return <PullCord
    className="rf-theme-cord"
    ariaLabel="Tema claro"
    pulled={theme === "light"}
    onPull={toggle}
    noEntrance
    config={{ stretchMax: 16, stretchToggle: 11 }}
  />;
}
