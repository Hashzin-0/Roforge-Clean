import React from "react";

// Flat tangent at each shoulder; the next tangent is shared with the bevel.
export const HEADER_LIP_POINTS = "M0 0 C4 0 6 14 8 28 L18 98 Q18.29 100 20 100 H80 Q81.71 100 82 98 L92 28 C94 14 96 0 100 0";

/** Skin only: siblings keep their real zero-clipping hit areas and focus rings. */
export function HeaderContour({className=""}:{className?:string}) {
 return <span className={("rf-header-contour "+className).trim()} aria-hidden="true">
  <span className="rf-header-contour-plate" data-theme-layer=""/>
  <span className="rf-header-contour-edge" data-theme-layer=""/>
  <svg className="rf-header-contour-lip" viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
   {/* Overlap the plate slightly, but never stroke the fill closure over the dock. */}
   <path className="rf-header-contour-lip-fill" d={HEADER_LIP_POINTS+" V-6 H0 Z"} fill="currentColor" stroke="none"/>
   <path className="rf-header-contour-lip-edge" d={HEADER_LIP_POINTS} fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke"/>
  </svg>
  <span className="rf-header-contour-edge" data-theme-layer=""/>
 </span>;
}
