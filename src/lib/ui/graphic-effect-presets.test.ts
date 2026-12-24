import { describe, expect, it } from "vitest";
import { applyGraphicEffectPreset, GRAPHIC_EFFECT_PRESETS } from "./graphic-effect-presets";
import { GraphicAppearanceSchema } from "./graphic-appearance";
import { requiresBakedAppearance } from "./graphic-appearance-preview";

describe("biblioteca de efeitos", () => {
  it("oferece pelo menos cinco holografias e presets válidos", () => {
    expect(GRAPHIC_EFFECT_PRESETS.filter(p => p.family === "Holográfico").length).toBeGreaterThanOrEqual(5);
    for (const preset of GRAPHIC_EFFECT_PRESETS) {
      expect(GraphicAppearanceSchema.safeParse(applyGraphicEffectPreset(undefined, preset.id)).success).toBe(true);
    }
  });
  it("mantém mais de cem efeitos únicos e categorias variadas", () => {
    expect(GRAPHIC_EFFECT_PRESETS.length).toBeGreaterThanOrEqual(100);
    expect(new Set(GRAPHIC_EFFECT_PRESETS.map(p => p.id)).size).toBe(GRAPHIC_EFFECT_PRESETS.length);
    expect(new Set(GRAPHIC_EFFECT_PRESETS.map(p => p.family)).size).toBeGreaterThanOrEqual(10);
    for (const preset of GRAPHIC_EFFECT_PRESETS.filter(p => p.family === "Glitch")) {
      expect(applyGraphicEffectPreset(undefined, preset.id).filters.some(f => f.kind === "glitch")).toBe(true);
    }
  });
  it("preserva máscara e opacidade e exige textura para glitch", () => {
    const appearance = applyGraphicEffectPreset({ fills: [], filters: [], blendMode: "normal",
      opacity: 0.5, mask: "shape", clipChildren: true }, "glitch");
    expect(appearance.opacity).toBe(0.5);
    expect(appearance.mask).toBe("shape");
    expect(appearance.filters[0].kind).toBe("glitch");
    expect(requiresBakedAppearance(appearance)).toBe(true);
    expect(() => applyGraphicEffectPreset(undefined, "unknown")).toThrow();
  });
});
