"use client";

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
