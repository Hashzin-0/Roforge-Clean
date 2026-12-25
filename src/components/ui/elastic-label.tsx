"use client";

import type { MotionValue } from "motion/react";
import { ElasticText } from "./vendor/godui/elastic-text/elastic-text";

export function ElasticLabel({ children, heading = false }: { children: string; heading?: boolean }) {
  return <>
    <span className="sr-only">{children}</span>
    <ElasticText
      aria-hidden
      className="rf-elastic-label"
      mode={heading ? "auto" : "hover"}
      loop={false}
      minWeight={heading ? 730 : 680}
      maxWeight={heading ? 860 : 850}
      radius={72}
      duration={1.5}
    >{children}</ElasticText>
  </>;
}

export function ElasticFeedbackText({ children, decorative = false, spotlight }: { children: string; decorative?: boolean; spotlight?: MotionValue<number> }) {
  return <>
    {!decorative && <span className="sr-only">{children}</span>}
    <ElasticText
      aria-hidden
      className="rf-elastic-label"
      mode="auto"
      loop={false}
      minWeight={650}
      maxWeight={870}
      duration={1.15}
      startOnView={false}
      autoSpotlight={spotlight}
    >{children}</ElasticText>
  </>;
}
