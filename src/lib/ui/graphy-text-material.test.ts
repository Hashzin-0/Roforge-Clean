import { describe, expect, it } from "vitest";
import { createDefaultDocument, createNodeForClass } from "./editor-document";
import { applyGraphyMaterial, GRAPHY_MATERIALS, graphyFontCss, graphyMaterialTextStyle, replaceGraphyNode } from "./graphy-text-material";
import { GraphyMaterialIdSchema } from "./graphy-text-types";
import { UiDocumentSchema } from "./schema";
import { exportRbxmx } from "./rbxmx-export";

describe("materiais Graphy",()=>{
  it("aplica todos os materiais com gradiente e contorno válidos e exportáveis",()=>{
    const doc=createDefaultDocument();
    for (const id of GraphyMaterialIdSchema.options) {
      const node=applyGraphyMaterial(createNodeForClass("TextLabel","title"),id);
      const root={...doc.root,children:[node]};
      const parsed=UiDocumentSchema.safeParse({...doc,root});
      expect(parsed.success, id).toBe(true);
      expect(node.children.map(child=>child.className)).toEqual(["UIGradient","UIStroke"]);
      expect(GRAPHY_MATERIALS[id].colors.length).toBeGreaterThan(1);
      expect(graphyMaterialTextStyle(id).backgroundImage).toContain("linear-gradient");
      const xml=exportRbxmx({...doc,root},"static").xml;
      expect(xml).toContain('class="UIGradient"');
      expect(xml).toContain('class="UIStroke"');
    }
  });
  it("substitui o material e restaura a cor original sem duplicar filhos",()=>{
    const original=createNodeForClass("TextButton","button");
    const gold=applyGraphyMaterial(original,"gold");
    const chrome=applyGraphyMaterial(gold,"chrome");
    expect(chrome.children).toHaveLength(2);
    const reset=applyGraphyMaterial(chrome,null);
    expect(reset.children).toHaveLength(0);
    expect(reset.properties.TextColor3).toEqual(original.properties.TextColor3);
    const root=replaceGraphyNode({...createDefaultDocument().root,children:[original]},gold);
    expect(root.children[0].children).toHaveLength(2);
  });
  it("protege efeitos existentes e elementos sem texto",()=>{
    const label=createNodeForClass("TextLabel","title");
    label.children=[createNodeForClass("UIGradient","existing")];
    expect(()=>applyGraphyMaterial(label,"fire")).toThrow();
    expect(()=>applyGraphyMaterial(createNodeForClass("Frame","frame"),"gold")).toThrow();
    expect(graphyFontCss("Code").fontFamily).toBe("monospace");
  });
});
