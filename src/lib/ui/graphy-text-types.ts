import { z } from "zod";
import { GraphyVariantOptionsSchema } from "./graphy-variant-options";

export const GRAPHY_LEGACY_BASE_IDS = [
  "gold","chrome","silver","fire","volcano","ice","holographic","neon",
  "amethyst","emerald","copper","obsidian","candy","galaxy","bronze","prism",
  "fireIllustrated","fireNeon","fireTorch","fireEmbers","fireBlue","fireLava",
  "earth","water","smoke","stellar","wood","stone","sand","electric",
  "plantVines","plantBranches","plantFlowers","plantHedge","plantMoss","plantRoots",
  "soapBubble","soapFoam","soapLetter","candleWax","waterDrops","waterSplash","waterWave"
] as const;
export const GRAPHY_NEW_BASE_IDS = ["mud","space","spaceTime"] as const;
export const GRAPHY_BASE_IDS = [...GRAPHY_LEGACY_BASE_IDS,...GRAPHY_NEW_BASE_IDS] as const;
export type GraphyLegacyBaseMaterialId=typeof GRAPHY_LEGACY_BASE_IDS[number];
export type GraphyNewBaseMaterialId=typeof GRAPHY_NEW_BASE_IDS[number];
export type GraphyBaseMaterialId = typeof GRAPHY_BASE_IDS[number];
/** Slots 1–6 are reserved for the published studies. The independently
 * constructed new studies have their own serialized IDs (7–12). */
export const GRAPHY_LEGACY_VARIANT_SLOTS = [1,2,3,4,5,6] as const;
export const GRAPHY_NEW_VARIANT_SLOTS = [7,8,9,10,11,12] as const;
export const GRAPHY_VARIANT_SLOTS = [...GRAPHY_LEGACY_VARIANT_SLOTS,...GRAPHY_NEW_VARIANT_SLOTS] as const;
export type GraphyStudySlot = typeof GRAPHY_LEGACY_VARIANT_SLOTS[number];
export type GraphyNewVariantSlot = typeof GRAPHY_NEW_VARIANT_SLOTS[number];
export type GraphyVariantSlot = typeof GRAPHY_VARIANT_SLOTS[number];
export type GraphyMaterialId = GraphyBaseMaterialId | `${GraphyLegacyBaseMaterialId}~${GraphyVariantSlot}` | `${GraphyNewBaseMaterialId}~${GraphyNewVariantSlot}`;
export function graphyHasLegacy(base:GraphyBaseMaterialId):base is GraphyLegacyBaseMaterialId {
  return (GRAPHY_LEGACY_BASE_IDS as readonly string[]).includes(base);
}
export function graphySlotsForBase(base:GraphyBaseMaterialId):readonly GraphyVariantSlot[] {
  return graphyHasLegacy(base)?GRAPHY_VARIANT_SLOTS:GRAPHY_NEW_VARIANT_SLOTS;
}
export function graphyIsLegacySlot(slot:GraphyVariantSlot):slot is GraphyStudySlot { return slot<=6; }
export function graphyStudySlot(slot:GraphyVariantSlot):GraphyStudySlot {return (slot<=6?slot:slot-6) as GraphyStudySlot;}
export function graphyVariantId(base:GraphyBaseMaterialId,slot:GraphyVariantSlot):GraphyMaterialId {
  if(!graphyHasLegacy(base)&&graphyIsLegacySlot(slot)) throw new Error("Este material não possui variantes anteriores.");
  return `${base}~${slot}` as GraphyMaterialId;
}
export function splitGraphyMaterial(id:GraphyMaterialId):{base:GraphyBaseMaterialId;slot?:GraphyVariantSlot} {
  const [base,slot]=id.split("~");
  return {base:base as GraphyBaseMaterialId,slot:slot?Number(slot) as GraphyVariantSlot:undefined};
}
const ids:GraphyMaterialId[]=[...GRAPHY_BASE_IDS,
  ...GRAPHY_BASE_IDS.flatMap(base=>graphySlotsForBase(base).map(slot=>graphyVariantId(base,slot)))];
export const GraphyMaterialIdSchema = z.enum(ids as [GraphyMaterialId,...GraphyMaterialId[]]);
export const GraphyTextSchema = z.object({
  material: GraphyMaterialIdSchema,
  originalColor: z.object({type:z.literal("Color3"),r:z.number().min(0).max(1),g:z.number().min(0).max(1),b:z.number().min(0).max(1)}).optional(),
  variantOptions: z.record(GraphyMaterialIdSchema,GraphyVariantOptionsSchema).optional()
}).strict().superRefine((value,ctx)=>{
  for(const [id,options] of Object.entries(value.variantOptions??{})){
    const base=splitGraphyMaterial(id as GraphyMaterialId).base;
    if(options?.form!==undefined&&!graphyHasLegacy(base)&&graphyIsLegacySlot(options.form))
      ctx.addIssue({code:z.ZodIssueCode.custom,path:["variantOptions",id,"form"],message:"Este material não possui construções anteriores."});
  }
});
