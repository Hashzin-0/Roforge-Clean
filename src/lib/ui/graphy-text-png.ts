import { graphyFontCss, type GraphyMaterialId } from "./graphy-text-material";
import { fireVariantForMaterial } from "./graphy-fire-presets";
import { renderGraphyFire } from "./graphy-fire-renderer";
import { renderGraphySurface } from "./graphy-surface-renderer";

/** The PNG and canvas preview use the same glyph-only renderer and transparent background. */
export function renderGraphyTextPng(text:string,font:string,materialId:GraphyMaterialId):HTMLCanvasElement {
  const css=graphyFontCss(font), spec=css.fontStyle+" "+css.fontWeight+" 160px "+css.fontFamily;
  const variant=fireVariantForMaterial(materialId);
  return (variant ? renderGraphyFire(text,spec,160,variant) : renderGraphySurface(text,spec,materialId)).canvas;
}
export function downloadGraphyTextPng(text:string,font:string,material:GraphyMaterialId) {
  const canvas=renderGraphyTextPng(text,font,material);
  canvas.toBlob(blob=>{
    if(!blob)return;
    const url=URL.createObjectURL(blob),link=document.createElement("a");
    link.href=url;link.download="graphy-"+material+".png";link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  },"image/png");
}
