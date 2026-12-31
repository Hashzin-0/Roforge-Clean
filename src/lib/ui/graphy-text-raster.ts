import { renderGraphyFire, type FireRaster } from "./graphy-fire-renderer";
import { fireVariantForMaterial } from "./graphy-fire-presets";
import { renderGraphySurface } from "./graphy-surface-renderer";
import { renderGraphyWaterDrops } from "./graphy-water-drops";
import { renderGraphyWaterDrops as renderLegacyWaterDrops } from "./graphy-legacy-water-drops";
import { renderGraphyInflated } from "./graphy-inflated";
import { renderGraphyBubble } from "./graphy-bubble-renderer";
import { renderGraphySmoke } from "./graphy-smoke-renderer";
import { renderGraphyBotanical } from "./graphy-botanical-renderer";
import { botanicalKind } from "./graphy-botanical-presets";
import { graphyFamily } from "./graphy-variant-registry";
import { applyGraphyVariantOptions, graphyVariantFont, type GraphyVariantOptions } from "./graphy-variant-options";
import { renderFireVariant } from "./graphy-variant-fire";
import { renderWaxVariant } from "./graphy-variant-wax";
import { renderLiquidVariant } from "./graphy-variant-liquid";
import { renderWaterStudy } from "./graphy-water-studies";
import { renderMineralVariant } from "./graphy-variant-mineral";
import { renderNatureVariant } from "./graphy-variant-nature";
import { renderOpticsVariant } from "./graphy-variant-optics";
import { renderIceMudVariant, renderMudStudy } from "./graphy-extra-ice-mud";
import { renderCosmicVariant } from "./graphy-extra-cosmic";
import { renderGalaxyLetterform } from "./graphy-galaxy-letterform";
import { graphyHasLegacy, graphyIsLegacySlot, graphyStudySlot, splitGraphyMaterial, type GraphyBaseMaterialId, type GraphyLegacyBaseMaterialId, type GraphyMaterialId, type GraphyStudySlot } from "./graphy-text-types";
import { graphyFamily as legacyFamily } from "./graphy-legacy-registry";
import { renderFireVariant as legacyFire } from "./graphy-legacy-fire";
import { renderWaxVariant as legacyWax } from "./graphy-legacy-wax";
import { renderLiquidVariant as legacyLiquid } from "./graphy-legacy-liquid";
import { renderMineralVariant as legacyMineral } from "./graphy-legacy-mineral";
import { renderNatureVariant as legacyNature } from "./graphy-legacy-nature";
import { renderOpticsVariant as legacyOptics } from "./graphy-legacy-optics";

const originals=new Map<string,FireRaster>();
/** Original presets use the original renderers. Variants derive from their
 * exact base, not from another variant, and never mutate the cached source. */
function original(text:string,font:string,id:GraphyBaseMaterialId,size:number,legacy=false):FireRaster {
  const fire=fireVariantForMaterial(id),botanical=botanicalKind(id);
  if(id==="mud")return renderIceMudVariant(renderGraphySurface(text,font,id,size),id,1,size,text,font);
  if(id==="space"||id==="spaceTime")return renderCosmicVariant(renderGraphySurface(text,font,id,size),id,1,size,text,font);
  if(id==="waterDrops")return (legacy?renderLegacyWaterDrops:renderGraphyWaterDrops)(text,font,size);
  if(id==="waterWave"||id==="waterSplash")return renderGraphyInflated(text,font,size,id==="waterWave"?"wave":"splash");
  if(id==="soapLetter"||id==="water"||id==="candleWax")
    return renderGraphyInflated(text,font,size,id==="soapLetter"?"soap":id==="water"?"water":"wax");
  if(id==="soapBubble"||id==="soapFoam")return renderGraphyBubble(text,font,size,id==="soapFoam");
  if(id==="smoke")return renderGraphySmoke(text,font,size);
  if(fire)return renderGraphyFire(text,font,size,fire);
  if(botanical)return renderGraphyBotanical(text,font,botanical,size);
  return renderGraphySurface(text,font,id,size);
}
/** The published engines are intentionally kept as separate implementations.
 * Their slot IDs, geometry, font choice and source dispatch never migrate to
 * the new engines unless the author explicitly edits construction/physics. */
function legacyVariant(source:FireRaster,base:GraphyLegacyBaseMaterialId,slot:GraphyStudySlot,size:number):FireRaster{
  switch(legacyFamily(base)){
    case "fire":return legacyFire(source,base,slot,size);
    case "wax":return legacyWax(source,base,slot,size);
    case "water":case "bubble":case "smoke":return legacyLiquid(source,base,slot,size);
    case "metal":case "gem":return legacyMineral(source,base,slot,size);
    case "nature":case "botany":return legacyNature(source,base,slot,size);
    case "optics":return legacyOptics(source,base,slot,size);
  }
}
/** Flat source used by the inspector's live 3D scene and by the final bake. */
export function renderGraphyFlatRaster(text:string,font:string,id:GraphyMaterialId,size=160,options?:GraphyVariantOptions):FireRaster {
  const parsed=splitGraphyMaterial(id);
  const base=parsed.base;
  // Original presets keep their native rendering until a material form or
  // physical parameter is explicitly edited. Global typography/colour/3D
  // controls also work on the original without replacing its construction.
  const physicalEdited=Object.values(options?.params??{}).some(value=>value!==undefined&&value!==50);
  const originalStudy=!parsed.slot && !options?.form && !physicalEdited;
  if(originalStudy){
    const chosenFont=graphyVariantFont(font,size,1,{...options,typeStyle:
      !options?.typeStyle||options.typeStyle==="auto"?"original":options.typeStyle});
    // The stellar populations form the glyphs themselves. Historical
    // galaxy~1..6 still use original()/legacyVariant() below.
    if(base==="galaxy")return applyGraphyVariantOptions(renderGalaxyLetterform(text,chosenFont,size,undefined,options),options);
    return applyGraphyVariantOptions(original(text,chosenFont,base,size,graphyHasLegacy(base)),options);
  }
  const requestedSlot=options?.form??parsed.slot??7;
  const slot=graphyStudySlot(requestedSlot);
  const legacy=graphyHasLegacy(base)&&graphyIsLegacySlot(requestedSlot)&&!physicalEdited;
  const effectiveFont=legacy
    ?graphyVariantFont(font,size,slot,{...options,typeStyle:!options?.typeStyle||options.typeStyle==="auto"?"original":options.typeStyle})
    :graphyVariantFont(font,size,slot,options);
  const key=JSON.stringify([text,effectiveFont,base,size,legacy]);
  let source=originals.get(key);
  if(!source){
    // The original six waterDrops studies used the inflated "drop" shape,
    // not the base's repeated droplets. Preserve this exact historical path.
    source=legacy&&base==="waterDrops"?renderGraphyInflated(text,effectiveFont,size,"drop"):original(text,effectiveFont,base,size,legacy);
    originals.set(key,source);
    if(originals.size>12)originals.delete(originals.keys().next().value!);
  }
  if(legacy&&graphyHasLegacy(base))return applyGraphyVariantOptions(legacyVariant(source,base,slot,size),options);
  let result:FireRaster;
  switch(graphyFamily(base)){
    case "mud":result=renderMudStudy(size,text,effectiveFont,slot,options);break;
    case "ice":result=renderIceMudVariant(source,base,slot,size,text,effectiveFont,options);break;
    case "cosmic":result=base==="galaxy"
      ?renderGalaxyLetterform(text,effectiveFont,size,slot,options)
      :renderCosmicVariant(source,base,slot,size,text,effectiveFont,options);break;
    case "fire":result=renderFireVariant(source,base,slot,size,text,effectiveFont,options);break;
    case "wax":result=renderWaxVariant(source,base,slot,size,text,effectiveFont,options);break;
    case "water":result=base==="water"&&slot<=5
      ?renderWaterStudy(source,base,slot,size,text,effectiveFont,options)
      :renderLiquidVariant(source,base,slot,size,text,effectiveFont,options);break;
    case "bubble":case "smoke":result=renderLiquidVariant(source,base,slot,size,text,effectiveFont,options);break;
    case "metal":case "gem":result=renderMineralVariant(source,base,slot,size,text,effectiveFont,options);break;
    case "nature":case "botany":result=renderNatureVariant(source,base,slot,size,text,effectiveFont,options);break;
    case "optics":result=renderOpticsVariant(source,base,slot,size,text,effectiveFont,options);break;
  }
  return applyGraphyVariantOptions(result,options);
}
export function renderGraphyRaster(text:string,font:string,id:GraphyMaterialId,size=160,options?:GraphyVariantOptions):FireRaster {
  return renderGraphyFlatRaster(text,font,id,size,options);
}
/** Load the 3D renderer only for an explicit 3D bake. Ordinary 2D swatches and
 * documents never load Three.js or create a WebGL context. */
export async function renderGraphyOutput(text:string,font:string,id:GraphyMaterialId,size=160,options?:GraphyVariantOptions):Promise<FireRaster>{
  const flat=renderGraphyFlatRaster(text,font,id,size,options);
  if(options?.renderMode!=="3d" || typeof document==="undefined")return flat;
  try{
    const {renderGraphy3D}=await import("./graphy-3d-renderer");
    return renderGraphy3D(flat,options.scene);
  }catch{return flat;}
}
