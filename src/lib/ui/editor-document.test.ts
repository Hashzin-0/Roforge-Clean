import { describe, expect, it } from "vitest";
import { UiDocumentSchema } from "./schema";
import { components, getComponentProperties } from "../registry/components";
import {
  getRobloxPropertyDefault,
  addChild,
  addSibling,
  cloneNodeWithFreshIds,
  reorderNode,
  createDefaultDocument,
  createNodeForClass,
  findNode,
  findParentId,
  removeNode,
  renameNode,
  removeNodeProperty,
  updateNodeUploadedImage,
  updateNodeProperty
} from "./editor-document";

describe("editor document operations", () => {
  it("creates a valid Roblox ScreenGui document", () => {
    const document = createDefaultDocument();
    expect(document.root.className).toBe("ScreenGui");
    expect(document.root.children).toHaveLength(0);
  });

  it("creates nodes accepted by the shared Roblox document schema", () => {
    for (const className of ["ScreenGui", "Frame", "TextLabel", "TextButton", "TextBox", "ImageLabel", "ImageButton", "ViewportFrame", "VideoFrame", "ScrollingFrame", "UIFlexItem", "UITableLayout", "UIListLayout", "UIGridLayout", "UIPageLayout", "UICorner", "UIStroke", "CanvasGroup", "UIShadow", "UIGradient", "UIPadding", "UIAspectRatioConstraint", "UISizeConstraint", "UITextSizeConstraint", "UIScale"]) {
      const root = createDefaultDocument();
      const node = className === "ScreenGui" ? root.root : createNodeForClass(className, "node-1");
      const candidate = className === "ScreenGui" ? root : addChild(root, root.root.id, node);
      expect(UiDocumentSchema.safeParse(candidate).success, className).toBe(true);
      if (className !== "ScreenGui") {
        const created = createNodeForClass(className, "node-1");
        for (const property of getComponentProperties(className)) {
          const value = created.properties[property.name];
          const defaultValue = getRobloxPropertyDefault(property, className);
          const isZeroDefault = typeof defaultValue === "number" ? defaultValue === 0
            : typeof defaultValue === "object" && defaultValue.type === "UDim" ? defaultValue.scale === 0 && defaultValue.offset === 0
            : typeof defaultValue === "object" && defaultValue.type === "UDim2" ? defaultValue.x.scale === 0 && defaultValue.x.offset === 0 && defaultValue.y.scale === 0 && defaultValue.y.offset === 0
            : typeof defaultValue === "object" && defaultValue.type === "Vector2" ? defaultValue.x === 0 && defaultValue.y === 0
            : false;
          const isZeroValue = typeof value === "number" ? value === 0
            : typeof value === "object" && value.type === "UDim" ? value.scale === 0 && value.offset === 0
            : typeof value === "object" && value.type === "UDim2" ? value.x.scale === 0 && value.x.offset === 0 && value.y.scale === 0 && value.y.offset === 0
            : typeof value === "object" && value.type === "Vector2" ? value.x === 0 && value.y === 0
            : false;
          if (value === undefined) expect(isZeroDefault, `${className}.${property.name} omitted only for native zero defaults`).toBe(true);
          else expect(isZeroValue, `${className}.${property.name} must not materialize zero defaults`).toBe(false);
          if (typeof value === "object" && value?.type === "EnumItem") {
            expect(value.value).not.toBe("");
            expect(property.enumOptions).toContain(value.value);
          }
        }
      }
    }
  });

  it("uses scale-based centered defaults for GUI objects", () => {
    const frame = createNodeForClass("Frame", "frame-defaults");
    expect(frame.properties.Position).toEqual({ type: "UDim2", x: { scale: 0.5, offset: 0 }, y: { scale: 0.5, offset: 0 } });
    expect(frame.properties.Size).toEqual({ type: "UDim2", x: { scale: 0.25, offset: 0 }, y: { scale: 0.25, offset: 0 } });
    expect(frame.properties.AnchorPoint).toEqual({ type: "Vector2", x: 0.5, y: 0.5 });

    const label = createNodeForClass("TextLabel", "label-defaults");
    expect(label.properties.Position).toEqual(frame.properties.Position);
    expect(label.properties.AnchorPoint).toEqual(frame.properties.AnchorPoint);
    expect(label.properties.Size).toEqual({ type: "UDim2", x: { scale: 0.2, offset: 0 }, y: { scale: 0.08, offset: 0 } });
  });

  it("clones a subtree with fresh IDs while preserving structure and properties", () => {
    const root = createDefaultDocument();
    const parent = createNodeForClass("Frame", "parent");
    const child = createNodeForClass("TextLabel", "child");
    const tree = addChild(addChild(root, "screen-root", parent), "parent", child);
    const source = findNode(tree.root, "parent");
    expect(source).toBeDefined();
    let nextId = 0;
    const clone = cloneNodeWithFreshIds(source!, () => `copy-${++nextId}`);
    expect(clone.id).toBe("copy-1");
    expect(clone.children[0].id).toBe("copy-2");
    expect(clone.children[0].className).toBe("TextLabel");
    expect(clone.properties.Position).toEqual(source?.properties.Position);
  });

  it("initializes every registered GuiObject with centered Scale geometry", () => {
    const guiClasses = components.filter((component) => {
      const properties = getComponentProperties(component.className);
      return ["Position", "Size", "AnchorPoint"].every((name) => properties.some((property) => property.name === name));
    });
    expect(guiClasses.length).toBeGreaterThan(0);
    for (const component of guiClasses) {
      const node = createNodeForClass(component.className, "default-" + component.className);
      const position = node.properties.Position;
      const size = node.properties.Size;
      const anchor = node.properties.AnchorPoint;
      expect(position).toMatchObject({ type: "UDim2", x: { scale: 0.5, offset: 0 }, y: { scale: 0.5, offset: 0 } });
      expect(size).toMatchObject({ type: "UDim2", x: { scale: expect.any(Number), offset: 0 }, y: { scale: expect.any(Number), offset: 0 } });
      if (!size || typeof size !== "object" || size.type !== "UDim2") throw new Error("Size não foi criada como UDim2 para " + component.className);
      expect(size.x.scale).toBeGreaterThan(0);
      expect(size.y.scale).toBeGreaterThan(0);
      expect(anchor).toEqual({ type: "Vector2", x: 0.5, y: 0.5 });
    }
  });

  it("adds a catalog class as a real child node", () => {
    const document = createDefaultDocument();
    const frame = createNodeForClass("Frame", "frame-1");
    const next = addChild(document, document.root.id, frame);
    expect(findNode(next.root, "frame-1")?.className).toBe("Frame");
    expect(findParentId(next.root, "frame-1")).toBe("screen-root");
  });

  it("adds a duplicated node as a sibling of its source", () => {
    const base = addChild(createDefaultDocument(), "screen-root", createNodeForClass("Frame", "source"));
    const next = addSibling(base, "source", createNodeForClass("Frame", "duplicate"));
    expect(next.root.children.map((node) => node.id)).toEqual(["source", "duplicate"]);
    expect(findParentId(next.root, "duplicate")).toBe("screen-root");
    expect(addSibling(base, "screen-root", createNodeForClass("Frame", "orphan"))).toBe(base);
  });

  it("reorders siblings and rejects moving a node into its own descendant", () => {
    const base = createDefaultDocument();
    const first = createNodeForClass("Frame", "first");
    const second = createNodeForClass("Frame", "second");
    const nested = createNodeForClass("Frame", "nested");
    const withNodes = addChild(addChild(addChild(base, "screen-root", first), "screen-root", second), "first", nested);
    const reordered = reorderNode(withNodes, "second", "screen-root", 0);
    expect(reordered.root.children.map((node) => node.id)).toEqual(["second", "first"]);
    expect(reorderNode(withNodes, "first", "nested", 0)).toBe(withNodes);
    const movedToEnd = reorderNode(reordered, "second", "screen-root", 2);
    expect(movedToEnd.root.children.map((node) => node.id)).toEqual(["first", "second"]);
  });

  it("updates a property without mutating the original document", () => {
    const document = addChild(createDefaultDocument(), "screen-root", createNodeForClass("Frame", "frame-1"));
    const next = updateNodeProperty(document, "frame-1", "Visible", false);
    expect(findNode(document.root, "frame-1")?.properties.Visible).toBe(true);
    expect(findNode(next.root, "frame-1")?.properties.Visible).toBe(false);
  });

  it("renames and removes a node while protecting the root", () => {
    const document = addChild(createDefaultDocument(), "screen-root", createNodeForClass("Frame", "frame-1"));
    const renamed = renameNode(document, "frame-1", "MainPanel");
    expect(findNode(renamed.root, "frame-1")?.name).toBe("MainPanel");
    expect(removeNode(renamed, "screen-root").root.className).toBe("ScreenGui");
    expect(findNode(removeNode(renamed, "frame-1").root, "frame-1")).toBeUndefined();
  });
});


describe("native ScreenGui and UICorner defaults", () => {
  it("starts with documented safe-area and layer defaults", () => {
    const screen = createDefaultDocument().root;
    expect(screen.properties.ClipToDeviceSafeArea).toBe(true);
    expect(screen.properties.DisplayOrder).toBe(0);
    expect(screen.properties.ScreenInsets).toEqual({ type: "EnumItem", enumType: "ScreenInsets", value: "CoreUISafeInsets" });
    expect(screen.properties.SafeAreaCompatibility).toEqual({ type: "EnumItem", enumType: "SafeAreaCompatibility", value: "FullscreenExtension" });
    expect(screen.properties.ZIndexBehavior).toEqual({ type: "EnumItem", enumType: "ZIndexBehavior", value: "Sibling" });
  });
  it("does not add UICorner automatically and uses its native eight-pixel default", () => {
    const frame = createNodeForClass("Frame", "plain-frame");
    expect(frame.children.some((child) => child.className === "UICorner")).toBe(false);
    expect(createNodeForClass("UICorner", "corner").properties.CornerRadius).toEqual({ type: "UDim", scale: 0, offset: 8 });
    expect(createNodeForClass("Frame", "frame").properties.Rotation).toBeUndefined();
    expect(createNodeForClass("UIStroke", "stroke").properties.Transparency).toBeUndefined();
  });
});

describe("UICorner shorthand editing", () => {
  it("writes CornerRadius to all four independent corner values", () => {
    const base = addChild(createDefaultDocument(), "screen-root", createNodeForClass("UICorner", "corner"));
    const radius = { type: "UDim" as const, scale: 0, offset: 18 };
    const next = updateNodeProperty(base, "corner", "CornerRadius", radius);
    const corner = findNode(next.root, "corner")!;
    for (const name of ["TopLeftRadius", "TopRightRadius", "BottomRightRadius", "BottomLeftRadius"]) expect(corner.properties[name]).toEqual(radius);
  });
});


describe("UICorner shorthand alias", () => {
  it("keeps CornerRadius synchronized with TopLeftRadius", () => {
    const base = addChild(createDefaultDocument(), "screen-root", createNodeForClass("UICorner", "corner"));
    const radius = { type: "UDim" as const, scale: 0.1, offset: 4 };
    const next = updateNodeProperty(base, "corner", "TopLeftRadius", radius);
    expect(findNode(next.root, "corner")?.properties.CornerRadius).toEqual(radius);
  });
});


describe("unset numeric properties and image assets", () => {
  it("keeps native zero defaults out of newly created document data", () => {
    const frame = createNodeForClass("Frame", "zero-defaults");
    expect(frame.properties.Rotation).toBeUndefined();
    expect(frame.properties.BackgroundTransparency).toBeUndefined();
    expect(createNodeForClass("UICorner", "corner").properties.CornerRadius).toEqual({ type: "UDim", scale: 0, offset: 8 });
  });

  it("clears an unset numeric property without writing zero", () => {
    const base = addChild(createDefaultDocument(), "screen-root", createNodeForClass("Frame", "frame"));
    const changed = updateNodeProperty(base, "frame", "Rotation", 24);
    const cleared = removeNodeProperty(changed, "frame", "Rotation");
    expect(findNode(cleared.root, "frame")?.properties.Rotation).toBeUndefined();
  });

  it("stores an uploaded image as editor metadata without corrupting the Roblox Image property", () => {
    const base = addChild(createDefaultDocument(), "screen-root", createNodeForClass("ImageLabel", "image"));
    const asset = { fileName: "portrait.png", mimeType: "image/png" as const, dataUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/vS8AAAAASUVORK5CYII=" };
    const next = updateNodeUploadedImage(base, "image", asset);
    expect(findNode(next.root, "image")?.editorData?.uploadedImage).toEqual(asset);
    expect(findNode(next.root, "image")?.properties.Image).toBe("");
    expect(UiDocumentSchema.safeParse(next).success).toBe(true);
    const cleared = updateNodeUploadedImage(next, "image");
    expect(findNode(cleared.root, "image")?.editorData?.uploadedImage).toBeUndefined();
  });
});
