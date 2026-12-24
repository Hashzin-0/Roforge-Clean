import { describe, expect, it } from "vitest";
import { addChild, createDefaultDocument, createNodeForClass } from "./editor-document";
import { makeNodeResponsive, setNodeResponsiveMode, normalizeResponsiveDocument, activeResponsiveRules, responsiveOverrides } from "./responsive-engine";

describe("Responsividade automática", () => {
  it("preserva o retângulo de referência e adiciona limites ao texto", () => {
    const node = createNodeForClass("TextLabel", "label");
    node.properties.Size = { type: "UDim2", x: { scale: 0.2, offset: 20 }, y: { scale: 0, offset: 40 } };
    const result = makeNodeResponsive(node, { width: 1000, height: 500 }, "constraint");
    expect(result.properties.Size).toEqual({ type: "UDim2", x: { scale: 0.22, offset: 0 }, y: { scale: 0.08, offset: 0 } });
    expect(result.properties.AnchorPoint).toEqual(node.properties.AnchorPoint);
    expect(result.properties.TextScaled).toBe(true);
    expect(result.children.filter(child => child.className === "UITextSizeConstraint")).toHaveLength(1);
    expect(makeNodeResponsive(result, { width: 1000, height: 500 }, "other").children).toHaveLength(result.children.length);
  });
  it("ignora dimensões inválidas", () => {
    const node = createNodeForClass("Frame", "frame");
    expect(makeNodeResponsive(node, { width: 0, height: 500 }, "id")).toBe(node);
  });
});

describe("Modo responsivo por componente", () => {
  it("ativa por padrão e permite fixar somente um componente", () => {
    const parent = { width: 960, height: 540 };
    const root = createDefaultDocument();
    const first = createNodeForClass("Frame", "first");
    const second = createNodeForClass("TextLabel", "second");
    const fixed = setNodeResponsiveMode(first, parent, "fixed");
    const doc = addChild(addChild(root, root.root.id, fixed), root.root.id, second);
    const normalized = normalizeResponsiveDocument(doc);
    expect(normalized.root.children[0].editorData?.responsiveMode).toBe("fixed");
    expect(normalized.root.children[0].properties.Size).toEqual({
      type: "UDim2", x: { scale: 0, offset: 240 }, y: { scale: 0, offset: 135 }
    });
    expect(normalized.root.children[1].properties.TextScaled).toBe(true);
    const restored = setNodeResponsiveMode(fixed, parent, "auto");
    expect(restored.properties.Size).toEqual(first.properties.Size);
  });

  it("suspende regras do componente fixo sem apagar suas configurações", () => {
    const doc = createDefaultDocument();
    const frame = setNodeResponsiveMode(createNodeForClass("Frame", "fixed"), { width: 960, height: 540 }, "fixed");
    const next = addChild(doc, doc.root.id, frame);
    next.responsive = [{ nodeId: "fixed", minWidth: 0, maxWidth: 2000, orientation: "any", properties: { Visible: false } }];
    expect(activeResponsiveRules(next)).toHaveLength(0);
    expect(responsiveOverrides(next, 390, 844).has("fixed")).toBe(false);
    expect(next.responsive).toHaveLength(1);
  });
});
