import { renderWaterDropOriginal } from "./graphy-variant-liquid";
import type { FireRaster } from "./graphy-fire-renderer";

/** Continuous rounded liquid glyphs. The legacy repeated teardrop icon is
 * retired: the letter outline becomes a smooth, refracting water body. */
export function renderGraphyWaterDrops(text:string,font:string,size=160):FireRaster {
  return renderWaterDropOriginal(text,font,size);
}
