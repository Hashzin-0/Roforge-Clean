"use client";

import {useEffect, useLayoutEffect, useRef, useState, type CSSProperties} from "react";
import {makeTitleCycle, randomDelay, titleFonts, titleFinishes, titleRotationFrames, titleTimeline, type TitleCycle} from "./section-title-motion";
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

type GlyphBox = {x: number; y: number; width: number; height: number; spread: number};
type PlayingTitle = {cycle: TitleCycle; layout: (GlyphBox | null)[]; timeline: ReturnType<typeof titleTimeline>};

function readTitleLayout(root: HTMLElement, source: HTMLElement, cycle: TitleCycle) {
  const text = source.firstChild;
  if (!text || text.nodeType !== Node.TEXT_NODE) return null;
  const bounds = root.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return null;
  const size = parseFloat(getComputedStyle(source).fontSize);
  if (!Number.isFinite(size)) return null;
  const range = document.createRange();
  const lines = new Map<number, GlyphBox[]>();
  let offset = 0;
  const layout = cycle.letters.map(({char}) => {
    const start = offset;
    offset += char.length;
    if (!char.trim()) return null;
    range.setStart(text, start);
    range.setEnd(text, offset);
    const rect = range.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const glyph = {x: rect.left - bounds.left, y: rect.top - bounds.top, width: rect.width, height: rect.height, spread: 0};
    // Text ranges retain the browser's real line breaks, alignment and metrics.
    const row = lines.get(rect.top);
    if (row) row.push(glyph);
    else lines.set(rect.top, [glyph]);
    return glyph;
  });
  if (layout.some((glyph, i) => !glyph && Boolean(cycle.letters[i].char.trim()))) return null;
  for (const line of lines.values()) {
    const first = line[0], last = line[line.length - 1];
    const edgeSpace = Math.min(bounds.left + first.x, innerWidth - (bounds.left + last.x + last.width));
    const available = Math.max(0, (edgeSpace - size * .9) * 2);
    const step = Math.min(size * .09, available / Math.max(1, line.length - 1));
    const middle = (line.length - 1) / 2;
    line.forEach((glyph, i) => { glyph.spread = (i - middle) * step; });
  }
  return lines.size ? layout : null;
}

export function SectionTitleEffects({children}: {children: string}) {
  const title = children.normalize("NFC");
  const root = useRef<HTMLSpanElement>(null);
  const source = useRef<HTMLSpanElement>(null);
  const previous = useRef<TitleCycle | null>(null);
  const sequence = useRef(0);
  const [playing, setPlaying] = useState<PlayingTitle | null>(null);

  useEffect(() => {
    const element = root.current;
    const original = source.current;
    if (!element || !original || typeof IntersectionObserver !== "function") return;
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
      setPlaying(null);
    };
    const schedule = () => {
      if (!alive || !allowed()) return;
      timer = setTimeout(async () => {
        const ticket = ++generation;
        // Wait for the existing local fonts before showing the first glyph.
        try {
          await Promise.all(titleFonts.map(font => document.fonts.load(`16px "${font}"`)));
        } catch {
          if (alive && ticket === generation && allowed()) schedule();
          return;
        }
        if (!alive || ticket !== generation || !allowed()) return;
        const cycle = makeTitleCycle(title, sequence.current, previous.current);
        const layout = readTitleLayout(element, original, cycle);
        if (!layout) return schedule();
        sequence.current++;
        previous.current = cycle;
        const timeline = titleTimeline(cycle, title.length);
        setPlaying({cycle, layout, timeline});
        timer = setTimeout(() => {
          setPlaying(null);
          schedule();
        }, timeline.end);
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
    window.addEventListener("resize", refresh);
    return () => {
      alive = false;
      generation++;
      if (timer !== undefined) clearTimeout(timer);
      observer.disconnect();
      settings.disconnect();
      media.removeEventListener("change", refresh);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("resize", refresh);
    };
  }, [title]);

  useLayoutEffect(() => {
    if (!playing || !root.current || typeof Element.prototype.animate !== "function") return;
    const animations = Array.from(root.current.querySelectorAll<HTMLElement>("[data-title-turn]")).map(node => {
      const i = Number(node.dataset.titleTurn);
      const phase = playing.timeline.letters[i];
      if (!phase) return null;
      return node.animate(titleRotationFrames(playing.cycle.letters[i], phase.rotate, playing.timeline.rotationOut.start), {
        delay: phase.rotate.start, duration: phase.rotate.end - phase.rotate.start, fill: "both",
      });
    });
    return () => animations.forEach(animation => animation?.cancel());
  }, [playing]);

  const {cycle, layout, timeline} = playing ?? {};
  const style = timeline ? {
    "--title-spacing-out": `${timeline.spacingOut.start}ms`,
    "--title-spacing-ms": `${timeline.spacingOut.end - timeline.spacingOut.start}ms`,
    "--title-source-in": `${timeline.spacingOut.end - 36}ms`,
  } as CSSProperties : undefined;
  return <span ref={root} className={`section-title-motion${playing ? " is-playing" : ""}`} style={style}>
    <span ref={source} className="section-title-original">{title}</span>
    {cycle && layout && timeline && <span key={cycle.id} className="section-title-overlay" aria-hidden="true">
      {cycle.letters.map((letter, index) => {
        const box = layout[index];
        const phase = timeline.letters[index];
        if (!box || !phase) return null;
        const vars = {
          left: box.x, top: box.y, width: box.width, height: box.height,
          "--title-spread": `${box.spread}px`,
          "--title-font": `"${titleFonts[letter.font]}"`,
          "--title-morph-ms": `${phase.morphIn.end - phase.morphIn.start}ms`,
          "--title-morph-in": `${phase.morphIn.start}ms`,
          "--title-morph-out": `${phase.morphOut.start}ms`,
          "--title-square-ms": phase.squareIn && `${phase.squareIn.end - phase.squareIn.start}ms`,
          "--title-square-in": phase.squareIn && `${phase.squareIn.start}ms`,
          "--title-square-out": phase.squareOut && `${phase.squareOut.start}ms`,
        } as CSSProperties;
        return <span key={index} className="section-title-letter" style={vars} data-font={letter.font === 0 ? "japanese" : undefined} data-finish={titleFinishes[letter.finish]}>
          <span className="section-title-spacing">
            {letter.square && <BrushSquare/>}
            <span className="section-title-glyph section-title-glyph-original">{letter.char}</span>
            <span className="section-title-turn" data-title-turn={index}>
              <span className="section-title-glyph section-title-glyph-new">{letter.char}</span>
            </span>
          </span>
        </span>;
      })}
    </span>}
  </span>;
}
