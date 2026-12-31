import { describe, expect, it } from "vitest";
import { insideDistance, shapeHash, shapeNoise } from "./graphy-shape";
import { botanicalKind } from "./graphy-botanical-presets";
import { fireVariantForMaterial } from "./graphy-fire-presets";
import { GRAPHY_MATERIALS, applyGraphyMaterial } from "./graphy-text-material";
import { GraphyMaterialIdSchema } from "./graphy-text-types";
import { createNodeForClass } from "./editor-document";

describe("geometria dos materiais Graphy",()=>{
  it("mede as bordas externas e os vazados sem preencher o interior do glifo",()=>{
    const w=9,h=9,p=new Uint8ClampedArray(w*h*4);
    for(let y=1;y<8;y++)for(let x=1;x<8;x++)if(x!==4||y!==4)p[(y*w+x)*4+3]=255;
    const d=insideDistance(p,w,h);
    expect(d[4*w+4]).toBe(0);
    expect(d[4*w+3]).toBe(1);
    expect(d[2*w+2]).toBeGreaterThan(1);
    expect(d[0]).toBe(0);
  });
  it("mantém o campo procedural determinístico e contínuo",()=>{
    expect(shapeHash(42,19)).toBe(shapeHash(42,19));
    expect(shapeNoise(2.25,3.5)).toBeCloseTo(shapeNoise(2.2501,3.5),3);
  });
  it("separa espécies, fogo e bolhas sem alterar o contrato de documento",()=>{
    const plants=["plantVines","plantBranches","plantFlowers","plantHedge","plantMoss","plantRoots"] as const;
    expect(new Set(plants.map(botanicalKind)).size).toBe(6);
    for(const id of plants){
      expect(GRAPHY_MATERIALS[id].texture).toBe("botanical");
      expect(fireVariantForMaterial(id)).toBeUndefined();
      expect(applyGraphyMaterial(createNodeForClass("TextLabel",id),id).editorData?.graphyText?.material).toBe(id);
    }
    expect(GRAPHY_MATERIALS.candleWax.texture).toBe("wax");
    expect(GraphyMaterialIdSchema.parse("soapLetter")).toBe("soapLetter");
    expect(GRAPHY_MATERIALS.soapLetter.texture).toBe("bubble");
    for(const id of ["water","waterDrops","waterSplash","waterWave"] as const){
      expect(GraphyMaterialIdSchema.parse(id)).toBe(id);
      expect(GRAPHY_MATERIALS[id].texture).toBe("water");
    }
    for(const id of ["soapBubble","soapFoam"] as const){
      expect(GraphyMaterialIdSchema.parse(id)).toBe(id);
      expect(GRAPHY_MATERIALS[id].texture).toBe("bubble");
    }
  });
});
