import {describe, expect, it} from "vitest";
import {makeTitleCycle, randomDelay, titleFonts, titleFinishes} from "./section-title-motion";

describe("section title motion", () => {
  it("keeps timing and finishes within their bounds", () => {
    for (const value of [0, .2, .5, .99, 1]) {
      const cycle = makeTitleCycle("Em números", 0, null, () => value);
      expect(cycle.duration).toBeGreaterThanOrEqual(1000);
      expect(cycle.duration).toBeLessThanOrEqual(5000);
      expect(randomDelay(() => value)).toBeGreaterThanOrEqual(2000);
      expect(randomDelay(() => value)).toBeLessThanOrEqual(8000);
      for (const letter of cycle.letters) {
        expect(letter.font).toBeLessThan(titleFonts.length);
        expect(letter.finish).toBeLessThan(titleFinishes.length);
        expect(letter.turnMs).toBeGreaterThanOrEqual(320);
        expect(letter.turnMs).toBeLessThanOrEqual(1080);
        expect(letter.swingDeg).toBeGreaterThanOrEqual(25);
        expect(letter.swingDeg).toBeLessThanOrEqual(45);
      }
    }
  });

  it("changes each letter's font and shifts squares on every cycle", () => {
    const first = makeTitleCycle("Biblioteca", 0, null, () => .3);
    const second = makeTitleCycle("Biblioteca", 1, first, () => .3);
    const third = makeTitleCycle("Biblioteca", 2, second, () => .3);
    first.letters.forEach((letter, index) => {
      expect(second.letters[index].font).not.toBe(letter.font);
      expect(third.letters[index].font).not.toBe(second.letters[index].font);
      expect(second.letters[index].square).toBe(!letter.square);
      expect(third.letters[index].square).toBe(letter.square);
    });
  });

  it("draws each letter's swing amplitude independently on every cycle", () => {
    const randomWithSwings = (...values: number[]) => {
      let calls = 0;
      return () => (++calls % 5 === 0 ? values.shift() ?? .5 : .5);
    };
    const first = makeTitleCycle("UI", 0, null, randomWithSwings(0, 1));
    const second = makeTitleCycle("UI", 1, first, randomWithSwings(.75, .1));
    expect(first.letters.map(letter => letter.swingDeg)).toEqual([25, 45]);
    expect(second.letters.map(letter => letter.swingDeg)).toEqual([40, 27]);
  });

  it("keeps spaces clear and normalizes accented letters", () => {
    const cycle = makeTitleCycle("Em nu\u0301meros", 0, null, () => 0);
    expect(cycle.letters.map(letter => letter.char).join("")).toBe("Em números");
    expect(cycle.letters.find(letter => letter.char === " ")?.square).toBe(false);
  });
});
