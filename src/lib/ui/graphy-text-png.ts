import { graphyFontCss, type GraphyMaterialId } from "./graphy-text-material";
import { renderGraphyOutput } from "./graphy-text-raster";
import type { GraphyVariantOptions } from "./graphy-variant-options";

/** Preview and PNG use identical transparent material geometry. */
export async function renderGraphyTextPng(text:string,font:string,materialId:GraphyMaterialId,options?:GraphyVariantOptions):Promise<HTMLCanvasElement> {
  const css=graphyFontCss(font),spec=css.fontStyle+" "+css.fontWeight+" 160px "+css.fontFamily;
  return (await renderGraphyOutput(text,spec,materialId,160,options)).canvas;
}
export async function downloadGraphyTextPng(text:string,font:string,material:GraphyMaterialId,options?:GraphyVariantOptions) {
  const canvas=await renderGraphyTextPng(text,font,material,options);
  canvas.toBlob(blob=>{
    if(!blob)return;
    const url=URL.createObjectURL(blob),link=document.createElement("a");
    link.href=url;link.download="graphy-"+material+".png";link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  },"image/png");
}
