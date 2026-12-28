"use client";

import {useEffect, useRef, useState, type CSSProperties} from "react";
import {ElasticLabel} from "@/components/ui/elastic-label";
import {makeTitleCycle, randomDelay, titleFonts, titleFinishes, type TitleCycle} from "./section-title-motion";
import "./section-title.css";

function BrushSquare() {
  return <svg className="section-title-square" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <path fill="currentColor" d="M4 7 57 3 61 8 58 12 62 14 60 23 63 28 59 35 62 40 58 48 61 53 55 57 8 61 3 56 6 50 2 44 5 37 2 32 5 25 2 20 6 14Z"/>
    <g className="section-title-scratches" fill="none" strokeWidth="1.3" strokeLinecap="round">
      <path d="m5 13 22-4m8-1 20-2M4 22l12-3m31-5 12-2M4 42l18-5m23-3 15-4M7 53l23-4m9 3 19-5M12 58l13-3"/>
      <path d="m9 29 7-2m30 15 12-4M35 13l11-2M5 49l9-2"/>
    </g>
  </svg>;
}

export function SectionTitleEffects({children, elastic = false}: {children: string; elastic?: boolean}) {
  const root = useRef<HTMLSpanElement>(null);
  const previous = useRef<TitleCycle | null>(null);
  const sequence = useRef(0);
  const [cycle, setCycle] = useState<TitleCycle | null>(null);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let alive = true;
    let generation = 0;
    const allowed = () => visible && !media.matches && document.visibilityState === "visible"
      && document.documentElement.dataset.motion !== "off";
    const clear = () => {
      generation++;
      if (timer !== undefined) clearTimeout(timer);
      timer = undefined;
      setCycle(null);
    };
    const schedule = () => {
      if (!alive || !allowed()) return;
      timer = setTimeout(async () => {
        const ticket = ++generation;
        // Wait for the local fonts before showing the first letter.
        try {
          await Promise.all(titleFonts.map(font => document.fonts.load(`16px "${font}"`)));
        } catch {
          if (alive && ticket === generation && allowed()) schedule();
          return;
        }
        if (!alive || ticket !== generation || !allowed()) return;
        const next = makeTitleCycle(children, sequence.current++, previous.current);
        previous.current = next;
        setCycle(next);
        // Allow the final letter to leave before starting the next random wait.
        timer = setTimeout(() => {
          setCycle(null);
          schedule();
        }, next.duration + children.length * 30 + 400);
      }, randomDelay());
    };
    const refresh = () => { clear(); if (allowed()) schedule(); };
    const observer = new IntersectionObserver(entries => {
      visible = entries[0]?.isIntersecting ?? false;
      refresh();
    }, {threshold: .2});
    const settings = new MutationObserver(refresh);
    settings.observe(document.documentElement, {attributes: true, attributeFilter: ["data-motion"]});
    observer.observe(element);
    media.addEventListener("change", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      alive = false;
      generation++;
      if (timer !== undefined) clearTimeout(timer);
      observer.disconnect();
      settings.disconnect();
      media.removeEventListener("change", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [children]);

  const style = cycle ? {"--title-duration": `${cycle.duration}ms`} as CSSProperties : undefined;
  return <span ref={root} className={`section-title-motion${cycle ? " is-playing" : ""}`} style={style}>
    <span className="section-title-original">{elastic ? <ElasticLabel heading ambient>{children}</ElasticLabel> : children}</span>
    {cycle && <span key={cycle.id} className="section-title-overlay" aria-hidden="true">
      {cycle.letters.map((letter, index) => {
        const vars = {
          "--title-font": `"${titleFonts[letter.font]}"`,
          "--title-enter": `${index * 30}ms`,
          "--title-exit": `${(cycle.letters.length - 1 - index) * 30}ms`,
          "--title-turn": `${letter.turnMs}ms`,
          "--title-from": `${-letter.direction * letter.swingDeg}deg`,
          "--title-to": `${letter.direction * letter.swingDeg}deg`,
        } as CSSProperties;
        return <span key={index} className={`section-title-letter${letter.char.trim() ? "" : " is-space"}`} style={vars} data-finish={titleFinishes[letter.finish]}>
          <span className="section-title-enter"><span className="section-title-exit">
            {letter.square && <BrushSquare/>}
            <span className="section-title-turn">{letter.char}</span>
          </span></span>
        </span>;
      })}
    </span>}
  </span>;
}
