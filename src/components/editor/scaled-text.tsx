"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

function measureLines(context: CanvasRenderingContext2D, text: string, width: number, wrapped: boolean): { count: number; maxWidth: number } {
  if (!wrapped) return { count: 1, maxWidth: context.measureText(text).width };
  const paragraphs = text.split("\n");
  let count = 0;
  let maxWidth = 0;
  for (const paragraph of paragraphs) {
    let line = "";
    for (const word of paragraph.split(/\s+/)) {
      const candidate = line ? `${line} ${word}` : word;
      const candidateWidth = context.measureText(candidate).width;
      if (line && candidateWidth > width) {
        maxWidth = Math.max(maxWidth, context.measureText(line).width);
        count += 1;
        line = word;
      } else line = candidate;
    }
    maxWidth = Math.max(maxWidth, context.measureText(line).width);
    count += 1;
  }
  return { count: Math.max(1, count), maxWidth };
}

export function ScaledText({ text, minTextSize = 1, maxTextSize = 100, wrapped = false, weight = 400, allowOverflow = false, children }: {
  text: string;
  minTextSize?: number;
  maxTextSize?: number;
  wrapped?: boolean;
  weight?: number;
  allowOverflow?: boolean;
  children?: ReactNode;
}) {
  const elementRef = useRef<HTMLSpanElement | null>(null);
  const [fontSize, setFontSize] = useState(Math.max(1, maxTextSize));
  useEffect(() => {
    const element = elementRef.current;
    const parent = element?.parentElement;
    const context = window.document.createElement("canvas").getContext("2d");
    if (!element || !parent || !context) return;
    const update = () => {
      const width = parent.clientWidth;
      const height = parent.clientHeight;
      if (width <= 0 || height <= 0) return;
      const family = window.getComputedStyle(parent).fontFamily || "Arial, sans-serif";
      let low = Math.max(1, Math.ceil(minTextSize));
      let high = Math.max(low, Math.floor(maxTextSize));
      let best = low;
      while (low <= high) {
        const candidate = Math.floor((low + high) / 2);
        context.font = `${weight} ${candidate}px ${family}`;
        const metrics = measureLines(context, text, width, wrapped);
        const fits = metrics.maxWidth <= width && metrics.count * candidate * 1.2 <= height;
        if (fits) { best = candidate; low = candidate + 1; }
        else high = candidate - 1;
      }
      setFontSize((current) => current === best ? current : best);
    };
    const observer = new ResizeObserver(update);
    observer.observe(parent);
    update();
    return () => observer.disconnect();
  }, [text, minTextSize, maxTextSize, wrapped, weight]);
  return <span ref={elementRef} style={{
    display: "block", width: "100%", height: "100%", fontSize, lineHeight: 1.2,
    whiteSpace: wrapped ? "normal" : "nowrap", overflow: allowOverflow ? "visible" : "hidden", overflowWrap: wrapped ? "anywhere" : "normal"
  }}>{children ?? text}</span>;
}
