import { describe, expect, it } from "vitest";
import { UiDocumentSchema } from "./schema";
import { createDefaultDocument, addChild, createNodeForClass } from "./editor-document";
import { valueAtTime, keyframesForAction } from "./motion-engine";
import { matchingRules, responsiveOverrides, previewNode } from "./responsive-engine";
import { exportRbxmx } from "./rbxmx-export";
import { motionControllerSource } from "./motion-controller-source";
import { responsiveControllerSource } from "./responsive-controller-source";

function docWithButton() {
  const doc = addChild(createDefaultDocument(), "screen-root", createNodeForClass("TextButton", "button"));
  return doc;
}

describe("phase 3 motion", () => {
  it("retains legacy actions without keyframes and interpolates their values", () => {
    const action = { nodeId: "button", trigger: "Activated" as const, property: "Rotation" as const, value: 90, duration: 0.5 };
    expect(UiDocumentSchema.safeParse({ ...docWithButton(), motion: [action] }).success).toBe(true);
    expect(keyframesForAction(action, 0)).toEqual([{ time: 0, value: 0 }, { time: 1, value: 90 }]);
    expect(valueAtTime(action, 1, 0)).toBe(90);
  });
  it("validates ordered keyframes and final values", () => {
    const valid = {
      nodeId: "button", trigger: "Activated" as const, property: "Rotation" as const,
      duration: 0.6, value: 90, easing: "Quad" as const, direction: "Out" as const, delay: 0.2,
      keyframes: [{ time: 0, value: 0 }, { time: 0.5, value: -20 }, { time: 1, value: 90 }]
    };
    expect(UiDocumentSchema.safeParse({ ...docWithButton(), motion: [valid] }).success).toBe(true);
    expect(valueAtTime(valid, 0.5, 0)).toBe(-20);
    expect(UiDocumentSchema.safeParse({ ...docWithButton(), motion: [{ ...valid, keyframes: [
      { time: 0, value: 0 }, { time: 0.2, value: 10 }, { time: 0.2, value: 90 }
    ] }] }).success).toBe(false);
    expect(UiDocumentSchema.safeParse({ ...docWithButton(), motion: [{ ...valid, value: 50 }] }).success).toBe(false);
    expect(UiDocumentSchema.safeParse({ ...docWithButton(), motion: [{ ...valid, easing: "RuntimeEval" }] }).success).toBe(false);
    expect(UiDocumentSchema.safeParse({ ...docWithButton(), motion: [{ ...valid, property: "ImageTransparency", value: 1, keyframes: [{ time: 0, value: 0 }, { time: 1, value: 1 }] }] }).success).toBe(false);
    const exported = exportRbxmx({ ...docWithButton(), motion: [valid] }, "static");
    expect(exported.xml).toContain("ResponsiveController");
    expect(exported.xml).toContain("MotionController");
    expect(exported.xml).toContain("keyframes = {");
    expect(exported.xml).toContain('easing = &quot;Quad&quot;');
    expect(exported.files.some((file) => file.path.endsWith("MotionConfig"))).toBe(true);
  });
});

describe("phase 3 responsive", () => {
  it("switches between orientation and width-specific breakpoints without mutating the document", () => {
    const doc = addChild(createDefaultDocument(), "screen-root", createNodeForClass("Frame", "panel"));
    const rule = { nodeId: "panel", minWidth: 0, maxWidth: 599, orientation: "portrait" as const,
      properties: { Visible: false } };
    const withRules = { ...doc, responsive: [rule] };
    expect(UiDocumentSchema.safeParse(withRules).success).toBe(true);
    expect(matchingRules(withRules.responsive, 390, 844)).toHaveLength(1);
    expect(matchingRules(withRules.responsive, 960, 540)).toHaveLength(0);
    const overrides = responsiveOverrides(withRules, 390, 844);
    expect(previewNode(withRules.root, overrides).children[0].properties.Visible).toBe(false);
    expect(withRules.root.children[0].properties.Visible).not.toBe(false);
    const exported = exportRbxmx(withRules, "static");
    expect(exported.xml).toContain("ResponsiveConfig");
    expect(exported.xml).toContain("minWidth = 0");
    expect(exported.xml).toContain('orientation = &quot;portrait&quot;');
    expect(exported.files.some((file) => file.path.endsWith("ResponsiveConfig"))).toBe(true);
    expect(exportRbxmx(withRules, "scripted").xml).toContain("ResponsiveController");
  });
  it("rejects impossible ranges, missing IDs and unknown responsive properties", () => {
    const doc = docWithButton();
    const base = { nodeId: "button", minWidth: 100, maxWidth: 600, orientation: "landscape",
      properties: { Visible: false } };
    expect(UiDocumentSchema.safeParse({ ...doc, responsive: [{ ...base, minWidth: 900 }] }).success).toBe(false);
    expect(UiDocumentSchema.safeParse({ ...doc, responsive: [{ ...base, nodeId: "missing" }] }).success).toBe(false);
    expect(UiDocumentSchema.safeParse({ ...doc, responsive: [{ ...base, properties: { Source: "print('a')" } }] }).success).toBe(false);
    expect(UiDocumentSchema.safeParse({ ...doc, responsive: [{ ...base, orientation: "invalid" }] }).success).toBe(false);
  });
});

describe("phase 3 client controllers", () => {
  it("runs a single frame scheduler, resets cancelled effects and honors reduced motion", () => {
    expect(motionControllerSource).toContain("local frame = RunService.RenderStepped:Connect(tick)");
    expect(motionControllerSource).toContain("state.elapsed = 0");
    expect(motionControllerSource).toContain("state.hasValue = false");
    expect(motionControllerSource).toContain("byTarget[target] = byTarget[target] or {}");
    expect(motionControllerSource).toContain("if GuiService.ReducedMotionEnabled then");
    expect(motionControllerSource).toContain("for _, connection in ipairs(connections) do connection:Disconnect() end");
    expect(motionControllerSource).toContain("gui.Destroying:Connect(cleanup)");
  });
  it("tracks viewport changes and restores original values when rules stop matching", () => {
    expect(responsiveControllerSource).toContain('GetPropertyChangedSignal("ViewportSize")');
    expect(responsiveControllerSource).toContain('GetPropertyChangedSignal("CurrentCamera")');
    expect(responsiveControllerSource).toContain('if nextValue == nil then nextValue = value end');
    expect(responsiveControllerSource).toContain('gui.Destroying:Connect(cleanup)');
  });
  it("rejects empty, malicious, or invalid responsive property types", () => {
    const doc = docWithButton();
    const base = { nodeId: "button", minWidth: 0, maxWidth: 600, orientation: "any" };
    expect(UiDocumentSchema.safeParse({ ...doc, responsive: [{ ...base, properties: {} }] }).success).toBe(false);
    expect(UiDocumentSchema.safeParse({ ...doc, responsive: [{
      ...base, properties: { Position: { type: "UDim2", x: { scale: Infinity, offset: 0 }, y: { scale: 0, offset: 0 } } }
    }] }).success).toBe(false);
    expect(UiDocumentSchema.safeParse({ ...doc, responsive: [{ ...base, properties: { Size: "Instance.new('Script')" } }] }).success).toBe(false);
  });
});
