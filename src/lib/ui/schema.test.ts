import { describe, expect, it } from "vitest";
import { UiDocumentSchema } from "./schema";
import { exportLuau } from "./luau-export";

const validDocument = {
  schemaVersion: "1.0" as const,
  name: "Inventory",
  root: {
    id: "screen",
    className: "ScreenGui",
    name: "InventoryGui",
    properties: { Enabled: true },
    children: [{
      id: "mainFrame",
      className: "Frame",
      name: "Main",
      properties: {
        Visible: true,
        BackgroundTransparency: 0.2,
        Size: {
          type: "UDim2" as const,
          x: { scale: 0.5, offset: 0 },
          y: { scale: 0.25, offset: 12 }
        },
        BackgroundColor3: { type: "Color3" as const, r: 0.2, g: 0.4, b: 0.8 }
      },
      children: []
    }]
  }
};

describe("UiDocumentSchema", () => {
  it("accepts primitive and typed Roblox values", () => {
    expect(UiDocumentSchema.safeParse(validDocument).success).toBe(true);
  });

  it("preserves validated vector geometry as editor metadata and exports an asset instruction", () => {
    const document = UiDocumentSchema.parse({
      ...validDocument,
      root: {
        ...validDocument.root,
        children: [{
          ...validDocument.root.children[0],
          className: "ImageLabel",
          name: "HeaderShape",
          properties: { Image: "" },
          editorData: {
            vectorShape: {
              kind: "polygon",
              points: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0.8, y: 1 }, { x: 0.2, y: 1 }],
              fill: "#9fc875",
              stroke: "#d8edc1",
              strokeWidth: 2
            }
          }
        }]
      }
    });
    const output = exportLuau(document);
    expect(document.root.children[0].editorData?.vectorShape?.points).toHaveLength(4);
    expect(output).toContain("Import assets/HeaderShape-");
    expect(output).toContain("rbxassetid://<generated asset id>");
    expect(output).not.toContain("editorData");
  });

  it("applies the default NumberSequence envelope to parsed output", () => {
    const parsed = UiDocumentSchema.parse({
      ...validDocument,
      root: {
        ...validDocument.root,
        children: [{
          ...validDocument.root.children[0],
          properties: {
            Opacity: {
              type: "NumberSequence",
              keypoints: [{ time: 0, value: 0 }, { time: 1, value: 1 }]
            }
          }
        }]
      }
    });

    expect(parsed.root.children[0].properties.Opacity).toEqual({
      type: "NumberSequence",
      keypoints: [
        { time: 0, value: 0, envelope: 0 },
        { time: 1, value: 1, envelope: 0 }
      ]
    });
  });

  it("rejects unknown document fields", () => {
    expect(UiDocumentSchema.safeParse({ ...validDocument, injected: true }).success).toBe(false);
  });

  it("rejects a child node with an empty class name", () => {
    const invalid = {
      ...validDocument,
      root: { ...validDocument.root, children: [{ ...validDocument.root.children[0], className: "" }] }
    };
    expect(UiDocumentSchema.safeParse(invalid).success).toBe(false);
  });

  it("rejects duplicated node identifiers", () => {
    const invalid = {
      ...validDocument,
      root: {
        ...validDocument.root,
        children: [{ ...validDocument.root.children[0], id: "screen" }]
      }
    };
    expect(UiDocumentSchema.safeParse(invalid).success).toBe(false);
  });

  it("rejects a known class property with an incompatible value type", () => {
    const invalid = {
      ...validDocument,
      root: {
        ...validDocument.root,
        children: [{
          ...validDocument.root.children[0],
          properties: { ...validDocument.root.children[0].properties, Size: "large" }
        }]
      }
    };
    expect(UiDocumentSchema.safeParse(invalid).success).toBe(false);
  });

  it("rejects Color3 components outside the 0-1 range", () => {
    const invalid = {
      ...validDocument,
      root: {
        ...validDocument.root,
        children: [{
          ...validDocument.root.children[0],
          properties: {
            ...validDocument.root.children[0].properties,
            BackgroundColor3: { type: "Color3", r: 255, g: 0, b: 0 }
          }
        }]
      }
    };
    expect(UiDocumentSchema.safeParse(invalid).success).toBe(false);
  });

  it("rejects NumberSequence keypoints that do not span 0 to 1", () => {
    const invalid = {
      ...validDocument,
      root: {
        ...validDocument.root,
        children: [{
          ...validDocument.root.children[0],
          properties: {
            Opacity: {
              type: "NumberSequence",
              keypoints: [{ time: 0.2, value: 0 }, { time: 1, value: 1 }]
            }
          }
        }]
      }
    };
    expect(UiDocumentSchema.safeParse(invalid).success).toBe(false);
  });
});

describe("exportLuau", () => {
  it("creates instances, preserves parent-child relationships and serializes typed values", () => {
    const parsed = UiDocumentSchema.parse(validDocument);
    const output = exportLuau(parsed);
    expect(output).toContain('Instance.new("ScreenGui")');
    expect(output).toContain('Instance.new("Frame")');
    expect(output).toContain("mainFrame.Parent = screen");
    expect(output).toContain("mainFrame.Size = UDim2.new(0.5, 0, 0.25, 12)");
    expect(output).toContain("mainFrame.BackgroundColor3 = Color3.new(0.2, 0.4, 0.8)");
    expect(output).toContain("return screen");
  });

  it("serializes EnumItem values as Enum expressions", () => {
    const parsed = UiDocumentSchema.parse({
      ...validDocument,
      root: {
        ...validDocument.root,
        children: [{
          ...validDocument.root.children[0],
          className: "ImageLabel",
          properties: { ScaleType: { type: "EnumItem", enumType: "ScaleType", value: "Fit" } }
        }]
      }
    });
    expect(exportLuau(parsed)).toContain("mainFrame.ScaleType = Enum.ScaleType.Fit");
  });

  it("escapes strings before writing Luau literals", () => {
    const parsed = UiDocumentSchema.parse({
      ...validDocument,
      root: { ...validDocument.root, name: 'Gui "Test"' }
    });
    expect(exportLuau(parsed)).toContain('screen.Name = "Gui \\"Test\\""');
  });

  it("creates valid unique variable names", () => {
    const parsed = UiDocumentSchema.parse({
      ...validDocument,
      root: { ...validDocument.root, id: "1-root" }
    });
    expect(exportLuau(parsed)).toContain("local _1_root = Instance.new");
    expect(exportLuau(parsed)).toContain("return _1_root");
  });
});


describe("inherited Roblox properties", () => {
  it("validates GuiObject properties inherited by Frame", () => {
    const invalid = {
      ...validDocument,
      root: {
        ...validDocument.root,
        children: [{
          ...validDocument.root.children[0],
          properties: { ...validDocument.root.children[0].properties, Rotation: "ninety" }
        }]
      }
    };
    expect(UiDocumentSchema.safeParse(invalid).success).toBe(false);
  });

  it("validates GuiButton properties inherited by TextButton", () => {
    const invalid = {
      ...validDocument,
      root: {
        ...validDocument.root,
        children: [{
          ...validDocument.root.children[0],
          className: "TextButton",
          properties: { AutoButtonColor: "yes" }
        }]
      }
    };
    expect(UiDocumentSchema.safeParse(invalid).success).toBe(false);
  });

  it("accepts open vector paths with two vertices and curved handles", () => {
    const pathDocument = {
      ...validDocument,
      root: {
        ...validDocument.root,
        children: [{
          ...validDocument.root.children[0],
          editorData: {
            vectorShape: {
              kind: "path" as const,
              points: [
                { x: 0, y: 0, outHandle: { x: 0.25, y: 0.1 } },
                { x: 1, y: 1, inHandle: { x: 0.75, y: 0.9 } }
              ],
              fill: "#ffffff",
              stroke: "#000000",
              strokeWidth: 2,
              closed: false
            }
          }
        }]
      }
    };
    expect(UiDocumentSchema.safeParse(pathDocument).success).toBe(true);
  });

  it("requires at least three vertices for a closed vector shape", () => {
    const invalidDocument = {
      ...validDocument,
      root: {
        ...validDocument.root,
        children: [{
          ...validDocument.root.children[0],
          editorData: {
            vectorShape: {
              kind: "polygon" as const,
              points: [{ x: 0, y: 0 }, { x: 1, y: 1 }],
              fill: "#ffffff",
              stroke: "#000000",
              strokeWidth: 2,
              closed: true
            }
          }
        }]
      }
    };
    expect(UiDocumentSchema.safeParse(invalidDocument).success).toBe(false);
  });
});


describe("uploaded image metadata", () => {
  it("accepts PNG/JPEG data URLs in editor metadata", () => {
    const parsed = UiDocumentSchema.parse({
      ...validDocument,
      root: {
        ...validDocument.root,
        children: [{
          ...validDocument.root.children[0],
          className: "ImageLabel",
          properties: { Image: "" },
          editorData: { uploadedImage: { fileName: "portrait.png", mimeType: "image/png", dataUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/vS8AAAAASUVORK5CYII=" } }
        }]
      }
    });
    expect(parsed.root.children[0].editorData?.uploadedImage?.fileName).toBe("portrait.png");
  });

  it("rejects MIME-correct data URLs with a mismatched PNG signature", () => {
    const invalid = { ...validDocument, root: { ...validDocument.root, children: [{ ...validDocument.root.children[0], className: "ImageLabel", properties: { Image: "" }, editorData: { uploadedImage: { fileName: "fake.png", mimeType: "image/png", dataUrl: "data:image/png;base64,aGVsbG8=" } } }] } };
    expect(UiDocumentSchema.safeParse(invalid).success).toBe(false);
  });

  it("rejects unsupported image MIME types and malformed data URLs", () => {
    const invalid = {
      ...validDocument,
      root: {
        ...validDocument.root,
        children: [{
          ...validDocument.root.children[0],
          className: "ImageLabel",
          properties: { Image: "" },
          editorData: { uploadedImage: { fileName: "script.svg", mimeType: "image/svg+xml", dataUrl: "data:image/svg+xml;base64,PHN2Zz4=" } }
        }]
      }
    };
    expect(UiDocumentSchema.safeParse(invalid).success).toBe(false);
  });
});


describe("uploaded image Luau export", () => {
  it("emits the asset import instruction without serializing a browser data URL as Image", () => {
    const parsed = UiDocumentSchema.parse({
      ...validDocument,
      root: {
        ...validDocument.root,
        children: [{
          ...validDocument.root.children[0],
          id: "uploadedImage",
          className: "ImageLabel",
          name: "Portrait",
          properties: { Image: "" },
          editorData: { uploadedImage: { fileName: "portrait.png", mimeType: "image/png", dataUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/vS8AAAAASUVORK5CYII=" } }
        }]
      }
    });
    const output = exportLuau(parsed);
    expect(output).toContain("Import assets/Portrait-uploadedImage.png");
    expect(output).toContain('uploadedImage.Image = "rbxassetid://<generated asset id>"');
    expect(output).not.toContain('uploadedImage.Image = ""');
    expect(output).not.toContain("data:image/png");
  });
});


describe("uploaded image ownership", () => {
  it("rejects an uploaded image attached to a non-image GuiObject", () => {
    const invalid = {
      ...validDocument,
      root: {
        ...validDocument.root,
        children: [{
          ...validDocument.root.children[0],
          className: "Frame",
          editorData: { uploadedImage: { fileName: "portrait.png", mimeType: "image/png", dataUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/vS8AAAAASUVORK5CYII=" } }
        }]
      }
    };
    expect(UiDocumentSchema.safeParse(invalid).success).toBe(false);
  });

  it("rejects a MIME type that does not match the data URL", () => {
    const invalid = {
      ...validDocument,
      root: {
        ...validDocument.root,
        children: [{
          ...validDocument.root.children[0],
          className: "ImageLabel",
          properties: { Image: "" },
          editorData: { uploadedImage: { fileName: "portrait.png", mimeType: "image/jpeg", dataUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/vS8AAAAASUVORK5CYII=" } }
        }]
      }
    };
    expect(UiDocumentSchema.safeParse(invalid).success).toBe(false);
  });
});
