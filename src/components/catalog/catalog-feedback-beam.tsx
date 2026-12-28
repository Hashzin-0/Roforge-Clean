"use client";

import { useEffect, useRef } from "react";
import { useMotionValue, useReducedMotion } from "motion/react";
import { ElasticFeedbackText } from "@/components/ui/elastic-label";

export function CatalogFeedbackBeam({ filterId, message, previous }: { filterId: string; message: string; previous: string }) {
  const lead = useRef<HTMLElement>(null);
  const incoming = useRef<HTMLSpanElement>(null);
  const position = useMotionValue(-3);
  const reduce = useReducedMotion();

  useEffect(() => {
    const dot = lead.current;
    const label = incoming.current;
    if (!dot || !label || reduce || document.documentElement.dataset.motion === "off") return;
    const letters = [...label.querySelectorAll<HTMLElement>("[data-elastic-segment]")];
    if (!letters.length) return;
    let frame = 0;
    const stop = () => {
      cancelAnimationFrame(frame);
      position.set(letters.length + 3);
    };
    const deadline = window.setTimeout(stop, 1500);
    const sync = () => {
      // The existing leading light particle is the clock for the letters.
      const dotRect = dot.getBoundingClientRect();
      const x = dotRect.left + dotRect.width / 2;
      const centers = letters.map(letter => {
        const rect = letter.getBoundingClientRect();
        return rect.left + rect.width / 2;
      });
      const first = centers[0];
      const last = centers[centers.length - 1];
      const right = centers.findIndex(center => center > x);
      if (x < first) position.set(Math.max(-3, (x - first) / 4));
      else if (x >= last) position.set(centers.length - 1 + Math.min(3, (x - last) / 4));
      else if (right > 0) {
        const left = right - 1;
        position.set(left + (x - centers[left]) / Math.max(1, centers[right] - centers[left]));
      }
      frame = requestAnimationFrame(sync);
    };
    frame = requestAnimationFrame(sync);
    dot.addEventListener("animationend", stop, { once: true });
    return () => {
      window.clearTimeout(deadline);
      cancelAnimationFrame(frame);
      dot.removeEventListener("animationend", stop);
    };
  }, [position, reduce]);

  return <>
    <div className="rf-showcase-goo" style={{ filter: "url(#" + filterId + ")" }}><i ref={lead}/><i/><i/></div>
    {previous && <span className="rf-beam-out">{previous}</span>}
    <span className="rf-beam-in" ref={incoming}><ElasticFeedbackText decorative spotlight={position} bounce>{message}</ElasticFeedbackText></span>
  </>;
}
