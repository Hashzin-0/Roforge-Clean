import { describe, expect, it } from "vitest";
import { addChild, createDefaultDocument, createNodeForClass, findNode } from "./editor-document";
import { bindDesignToken, createDesignToken, deleteDesignToken, updateDesignToken } from "./design-tokens";
import { createReusableComponent, instantiateComponent, saveComponentVariant, switchComponentVariant, updateComponentVariantFromInstance } from "./component-library";
import { UiDocumentSchema } from "./schema";
import { exportRbxmx } from "./rbxmx-export";

describe("fase 2: library, variants and tokens", () => {
  it("propagates a color token across bound instances and exports the concrete value", () => {
    let doc = createDefaultDocument();
    doc = addChild(doc, doc.root.id, createNodeForClass("Frame", "a"));
    doc = addChild(doc, doc.root.id, createNodeForClass("Frame", "b"));
    const color = { type: "Color3" as const, r: 0.1, g: 0.4, b: 0.7 };
    doc = createDesignToken(doc, { id: "primary", name: "Principal", value: color });
    doc = bindDesignToken(doc, "a", "BackgroundColor3", "primary");
    doc = bindDesignToken(doc, "b", "BackgroundColor3", "primary");
    const next = { type: "Color3" as const, r: 0.9, g: 0.1, b: 0.2 };
    doc = updateDesignToken(doc, "primary", next);
    expect(findNode(doc.root, "a")?.properties.BackgroundColor3).toEqual(next);
    expect(findNode(doc.root, "b")?.properties.BackgroundColor3).toEqual(next);
    expect(UiDocumentSchema.safeParse(doc).success).toBe(true);
    expect(exportRbxmx(doc).xml).toContain("<R>0.9</R><G>0.1</G><B>0.2</B>");
    doc = deleteDesignToken(doc, "primary");
    expect(findNode(doc.root, "a")?.properties.BackgroundColor3).toEqual(next);
    expect(findNode(doc.root, "a")?.editorData?.tokenBindings?.BackgroundColor3).toBeUndefined();
  });
  it("rejects invalid token refs and incompatible bindings", () => {
    let doc = createDefaultDocument();
    doc = addChild(doc, doc.root.id, createNodeForClass("TextLabel", "label"));
    doc = createDesignToken(doc, { id: "size", name: "Tamanho", value: 18 });
    expect(bindDesignToken(doc, "label", "TextColor3", "size")).toBe(doc);
    const invalid = { ...doc, root: { ...doc.root, editorData: { tokenBindings: { TextSize: "missing" } } } };
    expect(UiDocumentSchema.safeParse(invalid).success).toBe(false);
  });
  it("creates reusable components, instances and variant switching with stable root IDs", () => {
    let doc = createDefaultDocument();
    doc = addChild(doc, doc.root.id, createNodeForClass("Frame", "base"));
    doc = createReusableComponent(doc, "base", "component-1", "variant-a", "Card");
    doc = saveComponentVariant(doc, "component-1", "base", "variant-b", "Alternativa");
    let counter = 0;
    const createId = () => "new-" + ++counter;
    const instance = instantiateComponent(doc, doc.root.id, "component-1", "variant-a", createId);
    expect(instance.nodeId).toBeDefined();
    expect(findNode(instance.document.root, instance.nodeId!)).toBeDefined();
    doc = instance.document;
    doc = switchComponentVariant(doc, instance.nodeId!, "variant-b", createId);
    expect(findNode(doc.root, instance.nodeId!)?.editorData?.componentRef?.variantId).toBe("variant-b");
    doc = updateComponentVariantFromInstance(doc, "base", createId);
    expect(UiDocumentSchema.safeParse(doc).success).toBe(true);
    expect(exportRbxmx(doc, "static").xml).toContain('<Item class="Frame"');
  });
  it("rejects duplicate definition and variant IDs", () => {
    let doc = createDefaultDocument();
    doc = addChild(doc, doc.root.id, createNodeForClass("Frame", "root-frame"));
    doc = createReusableComponent(doc, "root-frame", "component", "default", "Box");
    const invalid = { ...doc, componentDefinitions: [doc.componentDefinitions![0], doc.componentDefinitions![0]] };
    expect(UiDocumentSchema.safeParse(invalid).success).toBe(false);
  });
});
