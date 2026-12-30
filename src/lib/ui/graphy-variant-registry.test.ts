import { describe, expect, it } from "vitest";
import { GRAPHY_BASE_IDS, GRAPHY_VARIANT_SLOTS, GraphyMaterialIdSchema, graphyVariantId, splitGraphyMaterial } from "./graphy-text-types";
import { graphyFamily, graphyVariantName } from "./graphy-variant-registry";
import { GRAPHY_MATERIALS } from "./graphy-text-material";

describe("Graphy material variants", () => {
  it("keeps every original ID and adds six stable named variants per effect", () => {
    expect(GRAPHY_BASE_IDS).toHaveLength(43);
    expect(GraphyMaterialIdSchema.options).toHaveLength(301);
    for (const base of GRAPHY_BASE_IDS) {
      expect(GraphyMaterialIdSchema.safeParse(base).success).toBe(true);
      expect(graphyFamily(base)).toBeTruthy();
      const names = new Set<string>();
      for (const slot of GRAPHY_VARIANT_SLOTS) {
        const id = graphyVariantId(base, slot);
        expect(GraphyMaterialIdSchema.safeParse(id).success).toBe(true);
        expect(splitGraphyMaterial(id)).toEqual({ base, slot });
        const name = graphyVariantName(base, slot);
        names.add(name);
        expect(GRAPHY_MATERIALS[id].label).toContain(name);
        expect(GRAPHY_MATERIALS[id].category).toBe(GRAPHY_MATERIALS[base].category);
      }
      expect(names.size).toBe(6);
    }
  });
  it("rejects unknown effects and slots", () => {
    for (const id of ["fire~0", "fire~7", "unknown~1", "fire~1~2"]) {
      expect(GraphyMaterialIdSchema.safeParse(id).success).toBe(false);
    }
  });
});
