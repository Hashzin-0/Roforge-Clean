import { renderGraphyFire, type FireRaster } from "./graphy-fire-renderer";
import { fireVariantForMaterial } from "./graphy-fire-presets";
import { renderGraphySurface } from "./graphy-surface-renderer";
import { renderGraphyWaterDrops } from "./graphy-water-drops";
import { renderGraphyInflated } from "./graphy-inflated";
import { renderGraphyBubble } from "./graphy-bubble-renderer";
import { renderGraphySmoke } from "./graphy-smoke-renderer";
import { renderGraphyBotanical } from "./graphy-botanical-renderer";
import { botanicalKind } from "./graphy-botanical-presets";
import type { GraphyMaterialId } from "./graphy-text-types";

/** One renderer dispatch for the editor, swatches and PNG export. */
export function renderGraphyRaster(text:string,font:string,id:GraphyMaterialId,size=160):FireRaster {
  const fire=fireVariantForMaterial(id),botanical=botanicalKind(id);
  if(id==="waterDrops")return renderGraphyWaterDrops(text,font,size);
  if(id==="waterWave"||id==="waterSplash")return renderGraphyInflated(text,font,size,id==="waterWave"?"wave":"splash");
  if(id==="soapLetter"||id==="water"||id==="candleWax")
    return renderGraphyInflated(text,font,size,id==="soapLetter"?"soap":id==="water"?"water":"wax");
  if(id==="soapBubble"||id==="soapFoam")return renderGraphyBubble(text,font,size,id==="soapFoam");
  if(id==="smoke")return renderGraphySmoke(text,font,size);
  if(fire)return renderGraphyFire(text,font,size,fire);
  if(botanical)return renderGraphyBotanical(text,font,botanical,size);
  return renderGraphySurface(text,font,id,size);
}
