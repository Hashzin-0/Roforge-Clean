import { describe, expect, it } from "vitest";
import { backgroundMaskProgress, fractureBounds, fractureContact, fractureQueue, fractureTimeline, fractureSpeeds, localFracture, makeFractureField } from "./theme-fracture-geometry";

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
    expect(contact.point.y).toBe(100);
    expect(contact.point.x).toBeCloseTo(80, -1);
    const local = localFracture(box, contact.point);
    expect(local.y).toBe(0);
    expect(local.radius).toBeGreaterThan(310);

  });

  it("keeps the exact contact order for coincident field arrivals and fractional bounds", () => {
    const box = { left: 1.25, top: 13.5, right: 24.75, bottom: 37 };
    const sampled: number[][] = [];
    const field = (x: number, y: number) => { sampled.push([x, y]); return y > 20 ? .1 : .2; };
    expect(fractureContact(box, { x: 13, y: 15 }, field)).toEqual({
      point: { x: 1.25, y: 37 }, side: "Bottom", time: .1,
    });
    expect(sampled).toEqual([
      [13, 15], [1.25, 13.5], [1.25, 37], [13, 13.5], [13, 37], [24.75, 13.5], [24.75, 37],
      [1.25, 13.5], [24.75, 13.5], [1.25, 25.25], [24.75, 25.25], [1.25, 37], [24.75, 37],
    ]);
    expect(fractureContact(box, { x: 13, y: 25.25 }, () => .5).side).toBe("Top");
  });

  it("gives the border only a slight advantage without inventing absent layers", () => {
    const first = Array.from({length:3120},(_,i)=>fractureQueue(true,()=>i/3120)[0]);
    expect(first.filter(x=>x==="border").length).toBeCloseTo(1120, -1);
    expect(first.filter(x=>x==="ink").length).toBeCloseTo(1000, -1);
    expect(first.filter(x=>x==="surface").length).toBeCloseTo(1000, -1);
    expect(fractureQueue(false,()=>.1)).toEqual(["surface","ink"]);
  });
  it("independently assigns the three speeds and the first available paint layer", () => {
    const layers = ["border", "surface", "ink"] as const;
    const first = fractureTimeline(layers, 230, () => .1);
    const slow = fractureTimeline(layers, 230, () => .92);
    expect(first[0]).toEqual({layer:"border",start:230,end:230+Math.round(fractureSpeeds[0]*.72)});
    expect(slow[0].start).toBe(230);
    expect(slow.at(-1)!.end).toBeGreaterThan(first.at(-1)!.end);
    expect(fractureTimeline(["ink"], 470, () => .4)).toEqual([{layer:"ink",start:470,end:692}]);
    expect(fractureTimeline(["surface","ink"], 35, () => .3)[0].layer).toBe("surface");
  });

  it("reveals some backdrop inside the mask without finishing before the elements", () => {
    const lastElement = 1097;
    const settling = lastElement + 56;
    const end = lastElement + 360;
    expect(backgroundMaskProgress(0, settling, end)).toBe(0);
    expect(backgroundMaskProgress(420, settling, end)).toBeGreaterThan(0);
    expect(backgroundMaskProgress(lastElement, settling, end)).toBeLessThan(.65);
    expect(backgroundMaskProgress(settling, settling, end)).toBeLessThan(1);
    expect(backgroundMaskProgress(end - 1, settling, end)).toBeLessThan(1);
    expect(backgroundMaskProgress(end, settling, end)).toBe(1);
    expect(backgroundMaskProgress(end + 64, settling, end)).toBe(1);
    const samples = Array.from({ length: end + 1 }, (_, ms) => backgroundMaskProgress(ms, settling, end));
    expect(samples.every((value, i) => i === 0 || value >= samples[i - 1])).toBe(true);
  });
});
