import React from "react";

// Continuous shoulder to bevel: no vertical step between the two.
export const HEADER_LIP_POINTS = "M0 0 C7 0 8 23 12 38 L25 100 H75 L88 38 C92 23 93 0 100 0";

/** Skin only: siblings keep their real zero-clipping hit areas and focus rings. */
export function HeaderContour({className=""}:{className?:string}) {
 return <span className={("rf-header-contour "+className).trim()} aria-hidden="true">
  <span className="rf-header-contour-plate" data-theme-layer=""/>
  <span className="rf-header-contour-edge" data-theme-layer=""/>
  <svg className="rf-header-contour-lip" viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
   <path className="rf-header-contour-lip-fill" d={HEADER_LIP_POINTS+"Z"} fill="currentColor"/>
   <path className="rf-header-contour-lip-edge" d={HEADER_LIP_POINTS} fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke"/>
  </svg>
  <span className="rf-header-contour-edge" data-theme-layer=""/>
 </span>;
}
