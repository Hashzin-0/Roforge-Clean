import { describe, expect, it } from "vitest";
import { addChild, createDefaultDocument, createNodeForClass } from "./editor-document";
import { createDesignToken, bindDesignToken } from "./design-tokens";
import { createReusableComponent } from "./component-library";
import { exportPortableLibrary, importPortableLibrary } from "./library-transfer";
import { UiDocumentSchema } from "./schema";

describe("portable component library", () => {
  it("exports and imports variants with token references, safely remapping colliding IDs", () => {
    let doc = createDefaultDocument();
    doc = addChild(doc, "screen-root", createNodeForClass("Frame", "frame"));
    doc = createDesignToken(doc, { id: "green", name: "Verde", value: { type: "Color3", r: 0.3, g: 0.7, b: 0.2 } });
    doc = bindDesignToken(doc, "frame", "BackgroundColor3", "green");
    doc = createReusableComponent(doc, "frame", "card", "default", "Card");
    const library = JSON.parse(exportPortableLibrary(doc)) as unknown;
    let imported = createDefaultDocument();
    let nextId = 0;
    imported = importPortableLibrary(imported, library, () => "unique-" + ++nextId);
    imported = importPortableLibrary(imported, library, () => "unique-" + ++nextId);
    expect(imported.componentDefinitions).toHaveLength(2);
    expect(imported.tokens).toHaveLength(2);
    const refs = imported.componentDefinitions!.map((item) => item.variants[0].root.editorData?.tokenBindings?.BackgroundColor3);
    expect(refs).toEqual(imported.tokens!.map((token) => token.id));
    expect(UiDocumentSchema.safeParse(imported).success).toBe(true);
  });
  it("rejects executable or malformed inputs without modifying the current document", () => {
    const original = createDefaultDocument();
    const invalid = { format: "Roforge-ComponentLibrary-v1", tokens: [], components: [
      { id: "bad", name: "Script", variants: [{ id: "a", name: "a", root: { id: "s", name: "s", className: "Script", properties: {}, children: [] } }] }
    ] };
    expect(() => importPortableLibrary(original, invalid, () => "new-id")).toThrow();
    expect(() => importPortableLibrary(original, { foo: true }, () => "new-id")).toThrow();
    expect(original.componentDefinitions).toBeUndefined();
  });
});
