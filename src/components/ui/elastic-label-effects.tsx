"use client";

import type { MotionValue } from "motion/react";
import { ElasticText } from "./vendor/godui/elastic-text/elastic-text";

export function ElasticLabelEffects({ children, heading = false, active = true, row = false, ambient = false }: { children: string; heading?: boolean; active?: boolean; row?: boolean; ambient?: boolean }) {
  return <>
    <span className="sr-only">{children}</span>
    <ElasticText
      aria-hidden
      className={heading ? "rf-elastic-label rf-elastic-dramatic" : "rf-elastic-label"}
      mode={heading ? "auto" : "hover"}
      loop={false}
      minWeight={heading ? (row ? 365 : 470) : 680}
      maxWeight={heading ? 900 : 850}
      dramatic={heading}
      active={active}
      ambient={ambient}
      startOnView={!row}
      radius={72}
      duration={row ? 1.04 : heading ? 1.3 : 1.5}
    >{children}</ElasticText>
  </>;
}

export function ElasticFeedbackTextEffects({ children, decorative = false, spotlight, bounce = false }: { children: string; decorative?: boolean; spotlight?: MotionValue<number>; bounce?: boolean }) {
  return <>
    {!decorative && <span className="sr-only">{children}</span>}
    <ElasticText
      aria-hidden
      className="rf-elastic-label rf-elastic-dramatic"
      mode="auto"
      loop={false}
      minWeight={350}
      maxWeight={900}
      dramatic
      duration={1.15}
      startOnView={false}
      autoSpotlight={spotlight}
      feedbackBounce={bounce}
    >{children}</ElasticText>
  </>;
}
