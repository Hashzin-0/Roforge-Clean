import { describe, expect, it } from "vitest";
import { createSampler, DEFAULT_BRUSH, detectBrushCells, sampleBrush, stepBrushVariant } from "./engine";

describe("brush sampling", () => {
  it("interpolates across pointer events and cycles variants", () => {
    const sampler = createSampler(7);
    const settings = { ...DEFAULT_BRUSH, size: 10, spacing: 0.5, distribution: "stamp" as const };
    const stamps = [
      ...sampleBrush(sampler, { x: 0, y: 0, pressure: 1 }, settings, 3),
      ...sampleBrush(sampler, { x: 3, y: 0, pressure: 1 }, settings, 3),
      ...sampleBrush(sampler, { x: 15, y: 0, pressure: 1 }, settings, 3)
    ];
    expect(stamps.map(s => s.x)).toEqual([0, 5, 10, 15]);
    expect(stamps.map(s => s.variant)).toEqual([0, 1, 2, 0]);
  });
  it("keeps random variation reproducible and follows direction", () => {
    const settings = { ...DEFAULT_BRUSH, variation: "random" as const, followStroke: true, scatter: 0.5 };
    const run = () => {
      const sampler = createSampler(42);
      sampleBrush(sampler, { x: 0, y: 0, pressure: 1 }, settings, 4);
      return sampleBrush(sampler, { x: 0, y: 100, pressure: 0.5 }, settings, 4);
    };
    expect(run()).toEqual(run());
    expect(run()[0].angle).toBe(90);
  });
  it("ignores invalid pointer positions", () => {
    expect(sampleBrush(createSampler(), { x: NaN, y: 0, pressure: 1 }, DEFAULT_BRUSH, 1)).toEqual([]);
  });
});
describe("brush sheet detection", () => {
  it("detects transparent gutters and skips empty cells", () => {
    const alpha = new Uint8ClampedArray([255,0,255, 0,0,0, 255,0,0]);
    expect(detectBrushCells(alpha, 3, 3)).toEqual([
      { x: 0, y: 0, width: 1, height: 1 },
      { x: 2, y: 0, width: 1, height: 1 },
      { x: 0, y: 2, width: 1, height: 1 }
    ]);
  });
  it("handles empty and opaque sheets", () => {
    expect(detectBrushCells(new Uint8ClampedArray(4), 2, 2)).toEqual([]);
    expect(detectBrushCells(new Uint8ClampedArray(4).fill(255), 2, 2)).toEqual([{ x: 0, y: 0, width: 2, height: 2 }]);
    expect(detectBrushCells(new Uint8ClampedArray(2), 2, 2)).toEqual([]);
  });
});

describe("alternância de variações", () => {
  it("alterna por pincelada apenas entre as variações selecionadas", () => {
    const settings = { ...DEFAULT_BRUSH, selectedVariants: [1, 3, 4] };
    const first = [0,1,2,3].map(i => sampleBrush(createSampler(1,i), { x: 0, y: 0, pressure: 1 }, settings, 5)[0].variant);
    expect(first).toEqual([1,3,4,1]);
  });
  it("mantém a escolha manual em todos os carimbos", () => {
    const settings = { ...DEFAULT_BRUSH, selectedVariants: [1,4], autoAlternate: false, activeVariant: 4, distribution: "stamp" as const };
    const sampler = createSampler();
    expect(sampleBrush(sampler, {x:0,y:0,pressure:1}, settings, 5)[0].variant).toBe(4);
    expect(sampleBrush(sampler, {x:100,y:0,pressure:1}, settings, 5).every(s => s.variant === 4)).toBe(true);
    expect(stepBrushVariant(settings, 5, 1).activeVariant).toBe(1);
    expect(stepBrushVariant(settings, 5, -1).activeVariant).toBe(1);
  });
});
