import type { GraphyMaterialId } from "./graphy-text-types";

export type FireVariant = "realistic" | "illustrated" | "neon" | "torch" | "embers" | "blue" | "lava" | "volcano";
const variants: Partial<Record<GraphyMaterialId, FireVariant>> = {
  fire: "realistic", volcano: "volcano", fireIllustrated: "illustrated", fireNeon: "neon",
  fireTorch: "torch", fireEmbers: "embers", fireBlue: "blue", fireLava: "lava"
};
export function fireVariantForMaterial(id: GraphyMaterialId): FireVariant | undefined {
  return variants[id];
}
