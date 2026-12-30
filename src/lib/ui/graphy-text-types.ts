import { z } from "zod";
export const GraphyMaterialIdSchema = z.enum([
  "gold","chrome","silver","fire","volcano","ice","holographic","neon",
  "amethyst","emerald","copper","obsidian","candy","galaxy","bronze","prism",
  "fireIllustrated","fireNeon","fireTorch","fireEmbers","fireBlue","fireLava",
  "earth","water","smoke","stellar","wood","stone","sand","electric",
  "plantVines","plantBranches","plantFlowers","plantHedge","plantMoss","plantRoots","soapBubble","soapFoam","soapLetter","candleWax","waterDrops","waterSplash","waterWave"
]);
export type GraphyMaterialId = z.infer<typeof GraphyMaterialIdSchema>;
export const GraphyTextSchema = z.object({
  material: GraphyMaterialIdSchema,
  originalColor: z.object({type:z.literal("Color3"),r:z.number().min(0).max(1),g:z.number().min(0).max(1),b:z.number().min(0).max(1)}).optional()
}).strict();

