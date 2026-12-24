import { describe, expect, it } from "vitest";
import { browserPreviewSupports } from "./property-preview-coverage";
import { getComponentProperties, components } from "@/lib/registry/components";
import { robloxEnumOptions, robloxEnumToken } from "./roblox-enums";
import { getRobloxPropertyDefault } from "./editor-document";

describe("Roblox property and enum contracts", () => {
  it("maps every selectable EnumItem to a serializable numeric token", () => {
    for (const component of components) {
      for (const property of getComponentProperties(component.className)) {
        if (!property.type.startsWith("Enum.")) continue;
        const enumType = property.type.slice(5);
        expect(property.enumOptions, component.className + "." + property.name).toEqual(robloxEnumOptions(enumType));
        expect(property.enumOptions?.length, component.className + "." + property.name).toBeGreaterThan(0);
        for (const member of property.enumOptions ?? []) {
          expect(robloxEnumToken(enumType, member), enumType + "." + member).toBeTypeOf("number");
        }
        const value = getRobloxPropertyDefault(property, component.className);
        if (typeof value === "object" && value.type === "EnumItem") {
          expect(robloxEnumToken(enumType, value.value), component.className + "." + property.name).toBeTypeOf("number");
        }
      }
    }
  });

  it("marks Studio-only effects instead of claiming invisible browser changes", () => {
    expect(browserPreviewSupports("UIStroke", "BorderStrokePosition")).toBe(true);
    expect(browserPreviewSupports("UIStroke", "LineJoinMode")).toBe(true);
    expect(browserPreviewSupports("UICorner", "BottomRightRadius")).toBe(true);
    expect(browserPreviewSupports("Frame", "BorderMode")).toBe(true);
    expect(browserPreviewSupports("ImageLabel", "ResampleMode")).toBe(true);
    expect(browserPreviewSupports("UIGradient", "Offset")).toBe(true);
    expect(browserPreviewSupports("UIGradient", "Type")).toBe(true);
    expect(browserPreviewSupports("UIGridLayout", "StartCorner")).toBe(true);
    expect(browserPreviewSupports("UIListLayout", "HorizontalFlex")).toBe(true);
    expect(browserPreviewSupports("UIFlexItem", "GrowRatio")).toBe(true);
    expect(browserPreviewSupports("ScrollingFrame", "AutomaticCanvasSize")).toBe(true);
    expect(browserPreviewSupports("ScrollingFrame", "ScrollingDirection")).toBe(true);
    expect(browserPreviewSupports("Frame", "Interactable")).toBe(false);
  });

  it("retains meaningful documentation for every registered property", () => {
    for (const component of components) {
      expect(component.sourceUrl).toContain("create.roblox.com/docs/");
      for (const property of getComponentProperties(component.className)) {
        expect(property.description.trim().length, component.className + "." + property.name).toBeGreaterThan(10);
      }
    }
  });
});
