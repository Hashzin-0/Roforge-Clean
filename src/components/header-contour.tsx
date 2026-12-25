import React from "react";

// These are the original points in the supplied 0–100 coordinate system.
// Only the width and depth of the detachable-looking, continuous lip change.
export const HEADER_LIP_POINTS = "M53.57 100L53.07 100.73L52.71 102.90L52.50 106.53L52.43 113.10L51.29 124.71L48.71 124.71L47.57 113.10L47.50 106.53L47.29 102.90L46.93 100.73L46.43 100";

/** Skin only: siblings keep their real zero-clipping hit areas and focus rings. */
export function HeaderContour({className=""}:{className?:string}) {
 return <span className={("rf-header-contour "+className).trim()} aria-hidden="true">
  <span className="rf-header-contour-plate" data-theme-layer=""/>
  <span className="rf-header-contour-edge" data-theme-layer=""/>
  <svg className="rf-header-contour-lip" viewBox="46.43 100 7.14 24.71" preserveAspectRatio="none" focusable="false">
   <path className="rf-header-contour-lip-fill" d={HEADER_LIP_POINTS+"Z"} fill="currentColor"/>
   <path className="rf-header-contour-lip-edge" d={HEADER_LIP_POINTS} fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke"/>
  </svg>
  <span className="rf-header-contour-edge" data-theme-layer=""/>
 </span>;
}
