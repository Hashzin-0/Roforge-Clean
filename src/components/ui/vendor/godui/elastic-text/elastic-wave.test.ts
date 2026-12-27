import { describe, expect, it } from "vitest";
import { counterElasticField, elasticEnergy, elasticFeedbackBounce, elasticTravel, nextElasticSweep } from "./elastic-wave";

describe("horizontal ElasticText wave", () => {
  it("separates glyphs about a moving spotlight without changing their order", () => {
    const left = elasticTravel(-2, 1, 3, true);
    const center = elasticTravel(0, 1, 3, true);
    const right = elasticTravel(2, 1, 3, true);
    expect(left).toBeLessThan(center);
    expect(center).toBeLessThan(right);
    expect(left).toBeCloseTo(-right);
    expect(right).toBeGreaterThan(elasticTravel(2, 1, 3, false));
  });

  it("holds maximum strength over the line and settles beyond its edges", () => {
    expect(elasticEnergy(2, 0, 5, 4)).toBe(1);
    expect(elasticEnergy(-2, 0, 5, 4)).toBe(.5);
    expect(elasticEnergy(9, 0, 5, 4)).toBe(0);
    expect(elasticTravel(2, 0, 3, true)).toBe(0);
  });
});

describe("ambient homepage sweeps", () => {
  it("draws both directions, independently with or without a midline hold", () => {
    const sweep = (variant: number) => {
      const sequence = [.5, .5, variant, .5];
      return nextElasticSweep(6, 4, 1.3, () => sequence.shift() ?? .5);
    };
    expect(sweep(.01).positions).toEqual([-4, 10]);
    expect(sweep(.26).positions).toEqual([10, -4]);
    expect(sweep(.51).positions).toEqual([-4, 3, 3, 10]);
    const reverse = sweep(.76);
    expect(reverse.positions).toEqual([10, 3, 3, -4]);
    expect(reverse.duration * (reverse.times[2] - reverse.times[1])).toBeCloseTo(1.5);
  });
  it("keeps interval, speed and pause within the requested bounds", () => {
    expect(nextElasticSweep(5, 4, 1.3, () => 0)).toMatchObject({ intervalMs: 4000, duration: 1.3, pause: 0 });
    const sequence = [.9999, .9999, .76, .9999];
    const slow = nextElasticSweep(5, 4, 1.3, () => sequence.shift() ?? 0);
    expect(slow.intervalMs).toBeLessThanOrEqual(12000);
    expect(slow.pause).toBeGreaterThanOrEqual(1);
    expect(slow.pause).toBeLessThanOrEqual(2);
    expect(slow.duration - slow.pause).toBeLessThan(1.7);
  });
});


describe("crossing homepage fronts", () => {
  it("draws the fifth variant without adding a hold or slowing the clock", () => {
    const sequence = [.5, .5, .91];
    const crossing = nextElasticSweep(6, 4, 1.3, () => sequence.shift() ?? 0);
    expect(crossing).toMatchObject({ crossing: true, intervalMs: 8000, pause: 0, positions: [-4, 10], times: [0, 1] });
    expect(crossing.duration).toBeCloseTo(1.3 * 1.145);
  });

  it("doubles center pressure and carries the two fronts onward", () => {
    const at = (glyph: number, position: number) => counterElasticField(glyph, position, 12, 4, true);
    expect(at(0, 0).influence).toBe(1);
    expect(at(12, 0).influence).toBe(1);
    expect(at(6, 6)).toEqual({ influence: 2, translate: 0 });
    expect(at(5, 6).translate).toBeCloseTo(-at(7, 6).translate);
    expect(at(4, 8).influence).toBe(1);
    expect(at(8, 8).influence).toBe(1);
    expect(at(0, 12).influence).toBe(1);
    expect(at(12, 12).influence).toBe(1);
    expect(at(0, 16)).toEqual({ influence: 0, translate: 0 });
  });
});

describe("catalog feedback bounce", () => {
  it("follows the spotlight glyph by glyph with one small lift and a softer landing", () => {
    const glyphs = [0, 1, 2];
    const position = 1.1;
    const bounce = glyphs.map(index => elasticFeedbackBounce(index - position));
    expect(bounce[0]).toBeGreaterThan(0);
    expect(bounce[1]).toBeCloseTo(-.12);
    expect(bounce[2]).toBe(0);
    expect(elasticFeedbackBounce(-1.45)).toBeCloseTo(.025);
    expect(elasticFeedbackBounce(-3)).toBe(0);
    expect(elasticFeedbackBounce(3)).toBe(0);
    expect(elasticFeedbackBounce(-.85)).toBe(0);
  });
});
