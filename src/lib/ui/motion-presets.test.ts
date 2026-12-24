import { describe, expect, it } from "vitest";
import { addChild, createDefaultDocument, createNodeForClass } from "./editor-document";
import { UiDocumentSchema } from "./schema";
import { MOTION_PRESETS, createPresetAction } from "./motion-presets";
import { motionValuesAtTime, motionSourceValue } from "./motion-engine";
import { exportRbxmx } from "./rbxmx-export";

function documentWithNode() {
  const node = createNodeForClass("TextButton", "target");
  return addChild(createDefaultDocument(), "screen-root", node);
}

describe("Motion Engine presets", () => {
  it("exposes a broad, unique, native-exportable preset library", () => {
    expect(MOTION_PRESETS.length).toBeGreaterThanOrEqual(48);
    expect(new Set(MOTION_PRESETS.map((preset) => preset.id)).size).toBe(MOTION_PRESETS.length);
    const doc = documentWithNode();
    for (const preset of MOTION_PRESETS) {
      const action = createPresetAction("target", preset.id);
      const valid = UiDocumentSchema.safeParse({ ...doc, motion: [action] });
      expect(valid.success, preset.id + ": " + (valid.success ? "" : valid.error.message)).toBe(true);
      const effect = motionValuesAtTime(action, 0.5, motionSourceValue(doc.root.children[0], action.property),
        { x: 24, y: -20 });
      expect(Object.values(effect).every((value) => Number.isFinite(value)), preset.id).toBe(true);
    }
  });

  it("exports the same animation inputs and numeric formulas to Luau", () => {
    const doc = documentWithNode();
    doc.motion = ["magnetic", "shine", "orbit", "breathing", "pop-in", "fade-in"].map((id) =>
      createPresetAction("target", id));
    const generated = exportRbxmx(doc, "static");
    expect(generated.xml).toContain("MotionController");
    expect(generated.xml).toContain("RoforgeMotionShine");
    expect(generated.xml).toContain("setOpacity");
    expect(generated.xml).toContain("PointerMove");
    expect(generated.xml).toContain("magnetic");
    expect(generated.xml).toContain("settings");
    expect(generated.xml).toContain("repeat");
    expect(generated.xml).toContain("math.sin");
  });

  it("uses matching cursor, orbit, looping and scale calculations", () => {
    const magnet = createPresetAction("target", "magnetic");
    const centered = motionValuesAtTime(magnet, 0.25, 0, { x: 0, y: 0 });
    expect(centered.PositionX).toBe(0);
    expect(centered.PositionY).toBe(0);
    const displaced = motionValuesAtTime(magnet, 0.25, 0, { x: 50, y: -20 });
    expect(displaced.PositionX).toBeCloseTo(32.5);
    expect(displaced.PositionY).toBeCloseTo(-13);
    const orbit = motionValuesAtTime(createPresetAction("target", "orbit"), 0.25, 0);
    expect(orbit.PositionX).toBeCloseTo(0);
    expect(orbit.PositionY).toBeCloseTo(14);
    const breathe = motionValuesAtTime(createPresetAction("target", "breathing"), 0.25, 1);
    expect(breathe.Scale).toBeCloseTo(1.055);
  });

  it("validates unsafe or nonsensical settings and retains older documents", () => {
    const doc = documentWithNode();
    expect(UiDocumentSchema.safeParse({ ...doc, motion: [{
      nodeId: "target", trigger: "MouseEnter", property: "Rotation", duration: 0.2, value: 12
    }] }).success).toBe(true);
    expect(UiDocumentSchema.safeParse({ ...doc, motion: [{
      ...createPresetAction("target", "magnetic"), settings: { radius: -12 }
    }] }).success).toBe(false);
    expect(UiDocumentSchema.safeParse({ ...doc, motion: [{
      ...createPresetAction("target", "magnetic"), settings: { radius: 100, unsafe: "loadstring" }
    }] }).success).toBe(false);
    expect(UiDocumentSchema.safeParse({ ...doc, motion: [{
      ...createPresetAction("target", "magnetic"), trigger: "Activated"
    }] }).success).toBe(false);
  });
});
