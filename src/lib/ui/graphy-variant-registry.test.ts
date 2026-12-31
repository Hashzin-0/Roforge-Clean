import { describe, expect, it } from "vitest";
import { GRAPHY_BASE_IDS, GRAPHY_LEGACY_BASE_IDS, GRAPHY_NEW_BASE_IDS, GRAPHY_NEW_VARIANT_SLOTS, GRAPHY_LEGACY_VARIANT_SLOTS, GraphyMaterialIdSchema, graphyHasLegacy, graphySlotsForBase, graphyStudySlot, graphyVariantId, splitGraphyMaterial } from "./graphy-text-types";
import { graphyFamily, graphyVariantName } from "./graphy-variant-registry";
import { graphyVariantName as previousName } from "./graphy-legacy-registry";
import { GRAPHY_MATERIALS } from "./graphy-text-material";

describe("Graphy material variants", () => {
  it("keeps the 258 previous IDs and adds 276 independently named variants", () => {
    expect(GRAPHY_BASE_IDS).toHaveLength(46);
    expect(GRAPHY_LEGACY_BASE_IDS).toHaveLength(43);
    expect(GRAPHY_NEW_BASE_IDS).toHaveLength(3);
    expect(GraphyMaterialIdSchema.options).toHaveLength(580);
    let oldCount=0,newCount=0;
    for (const base of GRAPHY_BASE_IDS) {
      expect(GraphyMaterialIdSchema.safeParse(base).success).toBe(true);
      expect(graphyFamily(base)).toBeTruthy();
      const names = new Set<string>();
      for (const slot of graphySlotsForBase(base)) {
        const id = graphyVariantId(base, slot);
        expect(GraphyMaterialIdSchema.safeParse(id).success).toBe(true);
        expect(splitGraphyMaterial(id)).toEqual({ base, slot });
        const name = graphyVariantName(base, slot);
        names.add(name);
        expect(GRAPHY_MATERIALS[id].label).toContain(name);
        expect(GRAPHY_MATERIALS[id].category).toBe(GRAPHY_MATERIALS[base].category);
        if(slot<=6)oldCount++;else newCount++;
      }
      expect(names.size).toBe(graphyHasLegacy(base)?12:6);
    }
    expect(oldCount).toBe(258);expect(newCount).toBe(276);
  });
  it("keeps historical names and serialized IDs, including the special family mappings",()=>{
    for(const base of GRAPHY_LEGACY_BASE_IDS)for(const slot of GRAPHY_LEGACY_VARIANT_SLOTS){
      expect(graphyVariantId(base,slot)).toBe(`${base}~${slot}`);
      expect(graphyVariantName(base,slot)).toBe(previousName(base,slot));
    }
    expect(GRAPHY_MATERIALS["fire~1"].label).toContain("Pluma concentrada");
    expect(GRAPHY_MATERIALS["fire~7"].label).toContain("Chama de vela");
    expect(GRAPHY_MATERIALS["ice~1"].label).toBe("Frozen · Corte em degraus");
    expect(GRAPHY_MATERIALS["galaxy~2"].label).toBe("Galaxy · Barrada");
    expect(GRAPHY_MATERIALS["water~2"].label).toContain("Onda longa");
    expect(GRAPHY_NEW_VARIANT_SLOTS.map(graphyStudySlot)).toEqual([1,2,3,4,5,6]);
  });
  it("names the distinct mud constructions and astronomical galaxy studies", () => {
    expect(GRAPHY_NEW_VARIANT_SLOTS.map(slot=>graphyVariantName("mud",slot))).toEqual([
      "Argila amassada","Barro em torrões","Lama revolvida","Lodo escorrente","Lama ressecada","Lama sedimentar",
    ]);
    expect(GRAPHY_NEW_VARIANT_SLOTS.map(slot=>graphyVariantName("galaxy",slot))).toEqual([
      "Espiral de braços finos","Espiral barrada","Elíptica de halo","Anel de formação estelar","Interação de marés","Galáxia irregular",
    ]);
  });
  it("rejects unknown effects/slots and historical IDs for entirely new materials", () => {
    for (const id of ["fire~0","fire~13","unknown~1","fire~1~2","mud~1","space~6","spaceTime~3"]) {
      expect(GraphyMaterialIdSchema.safeParse(id).success).toBe(false);
    }
    for(const base of GRAPHY_NEW_BASE_IDS){
      expect(graphySlotsForBase(base)).toEqual(GRAPHY_NEW_VARIANT_SLOTS);
      expect(()=>graphyVariantId(base,1)).toThrow();
      for(const slot of GRAPHY_NEW_VARIANT_SLOTS)expect(GraphyMaterialIdSchema.safeParse(graphyVariantId(base,slot)).success).toBe(true);
    }
  });
});
