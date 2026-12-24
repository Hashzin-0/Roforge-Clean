import { describe, expect, it } from "vitest";
import { cornerRadii, isBorderStroke, legacyBorderOutward, roundedRectPath, strokeGeometry, studioProperties } from "./roblox-appearance";
import { createNodeForClass, createDefaultDocument, addChild } from "./editor-document";
import { exportRbxmx } from "./rbxmx-export";
import { exportLuau } from "./luau-export";

const enumItem = (enumType: string, value: string) => ({ type: "EnumItem" as const, enumType, value });

describe("Roblox Studio appearance semantics", () => {
  it("keeps outer strokes outside, center half-inside and inner fully inside", () => {
    const stroke = createNodeForClass("UIStroke", "stroke");
    stroke.properties.Thickness = 10;
    const expected = [["Outer", 5], ["Center", 0], ["Inner", -5]] as const;
    for (const [position, outward] of expected) {
      stroke.properties.BorderStrokePosition = enumItem("BorderStrokePosition", position);
      const result = strokeGeometry(stroke, undefined, 200, 100);
      expect(result.thickness).toBe(10);
      expect(result.outward).toBe(outward);
    }
  });

  it("scales thickness and border offset using the shortest edge", () => {
    const stroke = createNodeForClass("UIStroke", "stroke");
    stroke.properties.Thickness = 0.1;
    stroke.properties.StrokeSizingMode = enumItem("StrokeSizingMode", "ScaledSize");
    stroke.properties.BorderOffset = { type: "UDim", scale: 0.15, offset: -2 };
    const geometry = strokeGeometry(stroke, undefined, 200, 100);
    expect(geometry.thickness).toBe(10);
    expect(geometry.outward).toBe(18);
  });

  it("does not introduce rounded arcs on square Outer/Bevel/Miter strokes", () => {
    const stroke = createNodeForClass("UIStroke", "stroke");
    stroke.properties.Thickness = 12;
    stroke.properties.LineJoinMode = enumItem("LineJoinMode", "Miter");
    const geometry = strokeGeometry(stroke, undefined, 120, 60);
    expect(geometry.outward).toBe(6);
    expect(geometry.join).toBe("miter");
    expect(geometry.path).not.toMatch(/(?:^| )A /);
    stroke.properties.LineJoinMode = enumItem("LineJoinMode", "Bevel");
    expect(strokeGeometry(stroke, undefined, 120, 60).join).toBe("bevel");
  });

  it("honors joins only without UICorner, as documented in the Roblox release", () => {
    const stroke = createNodeForClass("UIStroke", "stroke");
    stroke.properties.LineJoinMode = enumItem("LineJoinMode", "Bevel");
    expect(strokeGeometry(stroke, undefined, 150, 80).join).toBe("bevel");
    stroke.properties.LineJoinMode = enumItem("LineJoinMode", "Miter");
    expect(strokeGeometry(stroke, undefined, 150, 80).join).toBe("miter");
    const corner = createNodeForClass("UICorner", "corner");
    expect(strokeGeometry(stroke, corner, 150, 80).join).toBe("round");
    corner.properties.CornerRadius = { type: "UDim", scale: 0.5, offset: 0 };
    for (const name of ["TopLeftRadius", "TopRightRadius", "BottomRightRadius", "BottomLeftRadius"]) {
      delete corner.properties[name];
    }
    expect(cornerRadii(corner, 150, 80).topLeft).toBe(40);
    expect(roundedRectPath(150, 80, cornerRadii(corner, 150, 80))).toContain("A 40 40");
  });

  it("respects Enabled and the text contextual/border modes", () => {
    const stroke = createNodeForClass("UIStroke", "stroke");
    expect(isBorderStroke(stroke, false)).toBe(true);
    expect(isBorderStroke(stroke, true)).toBe(false);
    stroke.properties.ApplyStrokeMode = enumItem("ApplyStrokeMode", "Border");
    expect(isBorderStroke(stroke, true)).toBe(true);
    stroke.properties.Enabled = false;
    expect(isBorderStroke(stroke, false)).toBe(false);
  });

  it("matches the independent GuiObject BorderMode placement semantics", () => {
    expect(legacyBorderOutward("Outline", 10)).toBe(5);
    expect(legacyBorderOutward("Middle", 10)).toBe(0);
    expect(legacyBorderOutward("Inset", 10)).toBe(-5);
  });

  it("serializes the four UICorner radii rather than its non-replicated shorthand", () => {
    const corner = createNodeForClass("UICorner", "corner");
    corner.properties.CornerRadius = { type: "UDim", scale: 0.25, offset: 4 };
    for (const name of ["TopLeftRadius", "TopRightRadius", "BottomRightRadius", "BottomLeftRadius"]) {
      delete corner.properties[name];
    }
    const props = studioProperties(corner);
    expect(props.CornerRadius).toBeUndefined();
    expect(props.TopLeftRadius).toEqual({ type: "UDim", scale: 0.25, offset: 4 });
    const frame = createNodeForClass("Frame", "frame");
    frame.children.push(corner);
    const doc = addChild(createDefaultDocument(), "screen-root", frame);
    const xml = exportRbxmx(doc, "static").xml;
    expect(xml).toContain('<UDim name="TopLeftRadius"><S>0.25</S><O>4</O></UDim>');
    expect(xml).not.toContain('name="CornerRadius"');
    const script = exportLuau(doc);
    expect(script).toContain(".TopLeftRadius = UDim.new(0.25, 4)");
    expect(script).not.toContain(".CornerRadius =");
  });
});
