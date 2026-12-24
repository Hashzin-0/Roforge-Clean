import { describe, expect, it } from "vitest";
import { components, getComponentProperties } from "./components";

describe("Roblox component property inheritance", () => {
  it("exposes GuiObject properties on Frame", () => {
    const names = getComponentProperties("Frame").map((property) => property.name);
    expect(names).toContain("Position");
    expect(names).toContain("AnchorPoint");
    expect(names).toContain("ZIndex");
    expect(names).toContain("AutomaticSize");
  });

  it("composes GuiObject, GuiButton and text properties on TextButton", () => {
    const properties = getComponentProperties("TextButton");
    const names = properties.map((property) => property.name);
    expect(names).toContain("Visible");
    expect(names).toContain("AutoButtonColor");
    expect(names).toContain("Text");
    expect(names).toContain("TextColor3");
    expect(names.filter((name) => name === "Text")).toHaveLength(1);
    expect(components.find((component) => component.className === "TextButton")?.events).toContain("Activated");
  });

  it("composes image properties on ImageButton without duplicate names", () => {
    const names = getComponentProperties("ImageButton").map((property) => property.name);
    expect(names).toContain("Image");
    expect(names).toContain("ImageRectOffset");
    expect(names).toContain("ScaleType");
    expect(names).toContain("AutoButtonColor");
    expect(new Set(names).size).toBe(names.length);
  });

  it("registers CanvasGroup and native UI modifiers with documented properties", () => {
    expect(getComponentProperties("CanvasGroup").map((property) => property.name)).toContain("GroupTransparency");
    for (const className of ["UIShadow", "UIGradient", "UIPadding", "UIAspectRatioConstraint", "UISizeConstraint", "UITextSizeConstraint", "UIScale", "UIGridLayout", "UIPageLayout"]) {
      expect(components.some((component) => component.className === className)).toBe(true);
    }
    expect(getComponentProperties("UIShadow").map((property) => property.name)).toContain("BlurRadius");
    expect(getComponentProperties("UIGridLayout").map((property) => property.name)).toContain("FillDirection");
    expect(getComponentProperties("UIPageLayout").map((property) => property.name)).toContain("TweenTime");
  });

  it("provides official selectable options for every registered enum property", () => {
    const enumProperties = components.flatMap((component) => getComponentProperties(component.className))
      .filter((property) => property.type.startsWith("Enum."));
    expect(enumProperties.length).toBeGreaterThan(0);
    for (const property of enumProperties) {
      expect(property.enumOptions?.length, property.name + " (" + property.type + ")").toBeGreaterThan(0);
    }
    expect(getComponentProperties("UIStroke").find((property) => property.name === "LineJoinMode")?.enumOptions).toEqual(["Round", "Bevel", "Miter"]);
    expect(getComponentProperties("UIStroke").find((property) => property.name === "ApplyStrokeMode")?.enumOptions).toEqual(["Contextual", "Border"]);
    expect(getComponentProperties("UIStroke").find((property) => property.name === "BorderStrokePosition")?.enumOptions).toEqual(["Outer", "Center", "Inner"]);
    expect(getComponentProperties("UIStroke").find((property) => property.name === "StrokeSizingMode")?.enumOptions).toEqual(["FixedSize", "ScaledSize"]);
    expect(getComponentProperties("Frame").find((property) => property.name === "AutomaticSize")?.enumOptions).toEqual(["None", "X", "Y", "XY"]);
  });

  it("returns an empty list for an unknown class", () => {
    expect(getComponentProperties("UnknownGuiClass")).toEqual([]);
  });
});


describe("ScreenGui and native appearance metadata", () => {
  it("exposes ScreenGui and inherited LayerCollector properties", () => {
    const names = getComponentProperties("ScreenGui").map((property) => property.name);
    for (const name of ["Enabled", "ResetOnSpawn", "ZIndexBehavior", "ClipToDeviceSafeArea", "DisplayOrder", "SafeAreaCompatibility", "ScreenInsets", "IgnoreGuiInset"]) expect(names).toContain(name);
  });
  it("exposes the four independent UICorner radii", () => {
    expect(getComponentProperties("UICorner").map((property) => property.name)).toEqual(["BottomLeftRadius", "BottomRightRadius", "CornerRadius", "TopLeftRadius", "TopRightRadius"]);
  });
  it("registers common ScreenGui descendants", () => {
    for (const className of ["TextBox", "ViewportFrame", "VideoFrame"]) expect(components.some((component) => component.className === className)).toBe(true);
  });
});


describe("UIStroke documented property coverage", () => {
  it("exposes border placement, join, sizing and enable controls", () => {
    const names = getComponentProperties("UIStroke").map((property) => property.name);
    for (const name of ["ApplyStrokeMode", "BorderOffset", "BorderStrokePosition", "Color", "Enabled", "LineJoinMode", "StrokeSizingMode", "Thickness", "Transparency", "ZIndex"]) expect(names).toContain(name);
  });
});


describe("flex and table layout metadata", () => {
  it("exposes flex controls on UIListLayout", () => {
    const names = getComponentProperties("UIListLayout").map((property) => property.name);
    for (const name of ["HorizontalFlex", "VerticalFlex", "ItemLineAlignment", "Wraps"]) expect(names).toContain(name);
  });
  it("registers UIFlexItem and UITableLayout", () => {
    expect(getComponentProperties("UIFlexItem").map((property) => property.name)).toEqual(["FlexMode", "GrowRatio", "ItemLineAlignment", "ShrinkRatio"]);
    const names = getComponentProperties("UITableLayout").map((property) => property.name);
    for (const name of ["FillEmptySpaceColumns", "FillEmptySpaceRows", "MajorAxis", "Padding"]) expect(names).toContain(name);
  });
});
