import { renderGraphyFire, type FireRaster } from "./graphy-fire-renderer";
import { fireVariantForMaterial } from "./graphy-fire-presets";
import { renderGraphySurface } from "./graphy-surface-renderer";
import { renderGraphyWaterDrops } from "./graphy-water-drops";
import { renderGraphyInflated } from "./graphy-inflated";
import { renderGraphyBubble } from "./graphy-bubble-renderer";
import { renderGraphySmoke } from "./graphy-smoke-renderer";
import { renderGraphyBotanical } from "./graphy-botanical-renderer";
import { botanicalKind } from "./graphy-botanical-presets";
import { graphyFamily } from "./graphy-variant-registry";
import { renderFireVariant } from "./graphy-variant-fire";
import { renderWaxVariant } from "./graphy-variant-wax";
import { renderLiquidVariant } from "./graphy-variant-liquid";
import { renderMineralVariant } from "./graphy-variant-mineral";
import { renderNatureVariant } from "./graphy-variant-nature";
import { renderOpticsVariant } from "./graphy-variant-optics";
import { splitGraphyMaterial, type GraphyBaseMaterialId, type GraphyMaterialId } from "./graphy-text-types";

const originals=new Map<string,FireRaster>();
/** Original presets use the original renderers. Variants derive from their
 * exact base, not from another variant, and never mutate the cached source. */
function original(text:string,font:string,id:GraphyBaseMaterialId,size:number):FireRaster {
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
export function renderGraphyRaster(text:string,font:string,id:GraphyMaterialId,size=160):FireRaster {
  const {base,slot}=splitGraphyMaterial(id);
  if(!slot)return original(text,font,base,size);
  const key=JSON.stringify([text,font,base,size]);
  let source=originals.get(key);
  if(!source){
    source=base==="waterDrops"?renderGraphyInflated(text,font,size,"drop"):original(text,font,base,size);originals.set(key,source);
    if(originals.size>12)originals.delete(originals.keys().next().value!);
  }
  switch(graphyFamily(base)){
    case "fire":return renderFireVariant(source,base,slot,size);
    case "wax":return renderWaxVariant(source,base,slot,size);
    case "water":case "bubble":case "smoke":return renderLiquidVariant(source,base,slot,size);
    case "metal":case "gem":return renderMineralVariant(source,base,slot,size);
    case "nature":case "botany":return renderNatureVariant(source,base,slot,size);
    case "optics":return renderOpticsVariant(source,base,slot,size);
  }
}
