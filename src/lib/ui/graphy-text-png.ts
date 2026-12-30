import { graphyFontCss, type GraphyMaterialId } from "./graphy-text-material";
import { renderGraphyRaster } from "./graphy-text-raster";

/** Preview and PNG use identical transparent material geometry. */
export function renderGraphyTextPng(text:string,font:string,materialId:GraphyMaterialId):HTMLCanvasElement {
  const css=graphyFontCss(font),spec=css.fontStyle+" "+css.fontWeight+" 160px "+css.fontFamily;
  return renderGraphyRaster(text,spec,materialId,160).canvas;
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
