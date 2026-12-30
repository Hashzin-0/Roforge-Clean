import { z } from "zod";

export const GRAPHY_BASE_IDS = [
  "gold","chrome","silver","fire","volcano","ice","holographic","neon",
  "amethyst","emerald","copper","obsidian","candy","galaxy","bronze","prism",
  "fireIllustrated","fireNeon","fireTorch","fireEmbers","fireBlue","fireLava",
  "earth","water","smoke","stellar","wood","stone","sand","electric",
  "plantVines","plantBranches","plantFlowers","plantHedge","plantMoss","plantRoots",
  "soapBubble","soapFoam","soapLetter","candleWax","waterDrops","waterSplash","waterWave"
] as const;
export type GraphyBaseMaterialId = typeof GRAPHY_BASE_IDS[number];
export const GRAPHY_VARIANT_SLOTS = [1,2,3,4,5,6] as const;
export type GraphyVariantSlot = typeof GRAPHY_VARIANT_SLOTS[number];
export type GraphyMaterialId = GraphyBaseMaterialId | `${GraphyBaseMaterialId}~${GraphyVariantSlot}`;
export function graphyVariantId(base:GraphyBaseMaterialId,slot:GraphyVariantSlot):GraphyMaterialId {
  return `${base}~${slot}`;
}
export function splitGraphyMaterial(id:GraphyMaterialId):{base:GraphyBaseMaterialId;slot?:GraphyVariantSlot} {
  const [base,slot]=id.split("~");
  return {base:base as GraphyBaseMaterialId,slot:slot?Number(slot) as GraphyVariantSlot:undefined};
}
const ids:GraphyMaterialId[]=[...GRAPHY_BASE_IDS,
  ...GRAPHY_BASE_IDS.flatMap(base=>GRAPHY_VARIANT_SLOTS.map(slot=>graphyVariantId(base,slot)))];
export const GraphyMaterialIdSchema = z.enum(ids as [GraphyMaterialId,...GraphyMaterialId[]]);
export const GraphyTextSchema = z.object({
  material: GraphyMaterialIdSchema,
  originalColor: z.object({type:z.literal("Color3"),r:z.number().min(0).max(1),g:z.number().min(0).max(1),b:z.number().min(0).max(1)}).optional()
}).strict();
