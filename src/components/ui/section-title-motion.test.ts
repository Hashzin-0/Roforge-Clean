import {describe, expect, it} from "vitest";
import {makeTitleCycle, randomDelay, titleFonts, titleFinishes, titleTimeline, titleRotationFrames} from "./section-title-motion";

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
        expect(letter.swingDeg).toBeGreaterThanOrEqual(7);
        expect(letter.swingDeg).toBeLessThanOrEqual(25);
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
    expect(first.letters.map(letter => letter.swingDeg)).toEqual([7, 25]);
    expect(second.letters.map(letter => letter.swingDeg)).toEqual([20.5, 8.8]);
  });

  it("keeps spaces clear and normalizes accented letters", () => {
    const cycle = makeTitleCycle("Em nu\u0301meros", 0, null, () => 0);
    expect(cycle.letters.map(letter => letter.char).join("")).toBe("Em números");
    expect(cycle.letters.find(letter => letter.char === " ")?.square).toBe(false);
  });

  it("enforces each title-wide barrier and only introduces rotation near the morph tail", () => {
    const name = "Editor ao vivo";
    for (const random of [() => 0, () => .4, () => 1]) {
      const cycle = makeTitleCycle(name, 0, null, random);
      const t = titleTimeline(cycle, name.length);
      expect(t.spacingIn.end).toBe(t.squaresIn.start);
      expect(t.squaresIn.end).toBe(t.morphIn.start);
      expect(t.rotationOut.start).toBe(cycle.duration);
      expect(t.rotationOut.end).toBe(t.morphOut.start);
      expect(t.morphOut.end).toBe(t.squaresOut.start);
      expect(t.squaresOut.end).toBe(t.spacingOut.start);
      expect(t.end).toBe(cycle.duration + name.length * 30 + 400);
      const glyphs = t.letters.filter(phase => phase !== null);
      glyphs.forEach((phase, i) => {
        expect(phase.rotate.start).toBeGreaterThanOrEqual(t.morphIn.end - 46);
        expect(phase.rotate.start).toBeLessThan(t.morphIn.end);
        expect(phase.rotate.end).toBe(t.rotationOut.end);
        if (i > 0) {
          expect(phase.morphIn.start).toBeGreaterThan(glyphs[i - 1].morphIn.start);
          expect(phase.morphOut.start).toBeLessThan(glyphs[i - 1].morphOut.start);
        }
      });
      const squares = glyphs.filter(phase => phase.squareIn && phase.squareOut);
      expect(squares.map(phase => phase.squareIn?.start)).toEqual(
        squares.map(phase => phase.squareOut?.start).reverse().map(start => (start ?? 0) - t.squaresOut.start + t.squaresIn.start),
      );
    }
  });

  it("comes to rest at zero before morphing back, without changing the drawn extremes or direction", () => {
    for (const r of [.4, .9]) {
      const cycle = makeTitleCycle("Biblioteca", 1, null, () => r);
      const t = titleTimeline(cycle, 10);
      const p = t.letters[0]?.rotate;
      if (!p) throw new Error("Expected a playable letter");
      const letter = cycle.letters[0];
      const frames = titleRotationFrames(letter, p, t.rotationOut.start);
      expect(frames[0].transform).toBe("rotate(0deg)");
      expect(frames[1].transform).toBe(`rotate(${letter.direction * letter.swingDeg}deg)`);
      expect(frames[2].transform).toBe(`rotate(${-letter.direction * letter.swingDeg}deg)`);
      expect(frames[1].offset).toBeCloseTo(letter.turnMs / 2 / (p.end - p.start), 9);
      expect(frames.at(-1)).toMatchObject({offset: 1, transform: "rotate(0deg)"});
      expect(frames.at(-2)?.offset).toBeCloseTo((t.rotationOut.start - p.start) / (p.end - p.start), 9);
    }
  });
});
