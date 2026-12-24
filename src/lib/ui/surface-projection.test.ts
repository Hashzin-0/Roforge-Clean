import { describe, expect, it } from "vitest";
import { clientPointOnSurface, type SurfaceQuad } from "./surface-projection";

const canvas = { width: 960, height: 540 };
const point = (x: number, y: number) => ({ x, y });

describe("Editor3D inverse perspective coordinates", () => {
  it("maps an ordinary translated and scaled rectangle to Editor2D canvas positions", () => {
    const quad: SurfaceQuad = [point(100, 60), point(580, 60), point(580, 330), point(100, 330)];
    expect(clientPointOnSurface(quad, point(100, 60), canvas)).toEqual({ x: 0, y: 0 });
    const center = clientPointOnSurface(quad, point(340, 195), canvas)!;
    expect(center.x).toBeCloseTo(480, 6);
    expect(center.y).toBeCloseTo(270, 6);
    const outside = clientPointOnSurface(quad, point(700, 350), canvas)!;
    expect(outside.x).toBeGreaterThan(960);
    expect(outside.y).toBeGreaterThan(540);
  });

  it("inverts a rotated/scaled quadrilateral, including skew", () => {
    const quad: SurfaceQuad = [
      point(420, 90), point(510, 450), point(260, 510), point(170, 150)
    ];
    const halfway = point((quad[0].x + quad[2].x) / 2, (quad[0].y + quad[2].y) / 2);
    const hit = clientPointOnSurface(quad, halfway, canvas)!;
    expect(hit.x).toBeCloseTo(480, 5);
    expect(hit.y).toBeCloseTo(270, 5);
    const corner = clientPointOnSurface(quad, quad[3], canvas)!;
    expect(corner.x).toBeCloseTo(0, 5);
    expect(corner.y).toBeCloseTo(540, 5);
  });

  it("inverts genuine perspective foreshortening rather than bounding-box ratios", () => {
    const forward = (u: number, v: number) => {
      const w = 1 + 0.4 * u + 0.2 * v;
      return point((100 + 600 * u + 50 * v) / w, (200 + 20 * u + 400 * v) / w);
    };
    const quad: SurfaceQuad = [forward(0, 0), forward(1, 0), forward(1, 1), forward(0, 1)];
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1], [0.32, 0.74], [0.85, 0.13], [0.5, 0.5]]) {
      const result = clientPointOnSurface(quad, forward(u, v), canvas)!;
      expect(result.x).toBeCloseTo(u * 960, 5);
      expect(result.y).toBeCloseTo(v * 540, 5);
    }
  });

  it("handles a face flipped horizontally (Back/Left) without reversing pointer coordinates", () => {
    const quad: SurfaceQuad = [point(650, 80), point(170, 80), point(170, 350), point(650, 350)];
    expect(clientPointOnSurface(quad, point(170, 80), canvas)?.x).toBeCloseTo(960, 5);
    expect(clientPointOnSurface(quad, point(650, 350), canvas)?.y).toBeCloseTo(540, 5);
  });

  it("safely rejects degenerate, edge-on and nonfinite projections", () => {
    const collapsed: SurfaceQuad = [point(1, 1), point(2, 2), point(3, 3), point(4, 4)];
    expect(clientPointOnSurface(collapsed, point(3, 3), canvas)).toBeNull();
    const valid: SurfaceQuad = [point(0, 0), point(100, 0), point(100, 100), point(0, 100)];
    expect(clientPointOnSurface(valid, point(Number.NaN, 5), canvas)).toBeNull();
    expect(clientPointOnSurface(valid, point(5, 5), { width: 0, height: 540 })).toBeNull();
    expect(clientPointOnSurface(valid, point(5, 5), { width: Infinity, height: 540 })).toBeNull();
  });
});
