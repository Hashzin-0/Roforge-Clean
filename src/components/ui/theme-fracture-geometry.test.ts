import { describe, expect, it } from "vitest";
import { fractureBounds, fractureContact, fractureQueue, makeFractureField } from "./theme-fracture-geometry";

describe("cord tendrils", () => {
  it("starts at the physical cord and always reaches the visible corners", () => {
    expect(fractureBounds({ x: 900, y: -4 }, 390, 844).origin).toEqual({ x: 390, y: 0 });
    for (const [w, h] of [[320, 768], [1080, 1920], [2560, 1440]]) {
      const point = { x: w - 25, y: 80 };
      const field = makeFractureField(point, w, h, () => .5);
      expect(field(point.x, point.y)).toBe(0);
      for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) {
        expect(field(x, y)).toBeGreaterThan(0);
        expect(field(x, y)).toBeLessThan(1);
      }
    }
  });

  it("does not arrive at equal radii together and rotates between pulls", () => {
    const point = { x: 400, y: 400 };
    const a = makeFractureField(point, 800, 800, () => .3);
    const b = makeFractureField(point, 800, 800, () => .86);
    const times = Array.from({ length: 64 }, (_, n) => a(400 + Math.sin(n) * 200, 400 + Math.cos(n) * 200));
    expect(Math.max(...times) - Math.min(...times)).toBeGreaterThan(.15);
    expect(a(200, 400)).not.toBeCloseTo(b(200, 400), 6);
  });

  it("starts on the edge the field actually touches, even with a distant centre", () => {
    const p = { x: 350, y: 0 };
    const box = { left: 0, top: 100, right: 390, bottom: 150 };
    const field = (x: number, y: number) => Math.hypot(x - 80, y) / 500;
    const contact = fractureContact(box, p, field);
    expect(contact.side).toBe("Top");
    expect(contact.time).toBeLessThan(field(195, 125));
  });

  it("usually puts borders first without forcing them or creating phantom borders", () => {
    expect(fractureQueue(true, () => .1)[0]).toBe("border");
    expect(fractureQueue(true, () => .75)[0]).toBe("border");
    expect(fractureQueue(true, (() => { const values = [.9, .01, .7]; return () => values.shift() ?? 0; })())[0]).toBe("ink");
    expect(fractureQueue(false, () => .1)).toEqual(["ink", "surface"]);
  });
});
