import { describe, expect, it } from "vitest";
import { BRUSH_PRESETS, BRUSH_VARIANTS, selectedBrushVariants } from "./presets";

describe("biblioteca de pincéis", () => {
  it("inclui pena e corrente e IDs únicos com cinco variações", () => {
    expect(BRUSH_PRESETS.length).toBeGreaterThanOrEqual(30);
    expect(new Set(BRUSH_PRESETS.map(p => p[0])).size).toBe(BRUSH_PRESETS.length);
    expect(BRUSH_PRESETS.map(p => p[0])).toContain("feather");
    expect(BRUSH_PRESETS.map(p => p[0])).toContain("chain");
    expect(BRUSH_VARIANTS).toHaveLength(5);
  });
  it("descarta índices inválidos e mantém uma escolha utilizável", () => {
    expect(selectedBrushVariants([4, 4, -1, 8, 1], 5)).toEqual([4, 1]);
    expect(selectedBrushVariants([], 5)).toEqual([0]);
    expect(selectedBrushVariants([0], 0)).toEqual([]);
  });
});
