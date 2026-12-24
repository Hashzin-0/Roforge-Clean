import { describe, expect, it } from "vitest";
import { buildRoundedVectorPath, buildVectorPath } from "./vector-geometry";
import type { VectorShape } from "./schema";

const baseShape: VectorShape = {
  kind: "polygon",
  points: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }],
  fill: "#ffffff",
  stroke: "#000000",
  strokeWidth: 2,
  closed: true
};

describe("vector geometry", () => {
  it("closes polygon paths with a final segment and Z", () => {
    const path = buildVectorPath(baseShape);
    expect(path).toContain("M 0 0");
    expect(path).toContain("Z");
  });

  it("keeps open line paths open", () => {
    const path = buildVectorPath({ ...baseShape, kind: "path", points: baseShape.points.slice(0, 2), closed: false });
    expect(path).toBe("M 0 0 L 1000 0");
    expect(path).not.toContain("Z");
  });

  it("uses cubic bezier handles for curved segments", () => {
    const path = buildVectorPath({
      ...baseShape,
      kind: "path",
      points: [
        { x: 0, y: 0, outHandle: { x: 0.2, y: 0.4 } },
        { x: 1, y: 1, inHandle: { x: 0.8, y: 0.6 } }
      ],
      closed: false
    });
    expect(path).toContain("C 200 400 800 600 1000 1000");
  });
});


describe("rounded vector geometry", () => {
  it("rounds polygon vertices only when a UICorner radius is provided", () => {
    const shape = { kind: "polygon" as const, points: [{ x: 0.1, y: 0.1 }, { x: 0.9, y: 0.1 }, { x: 0.9, y: 0.9 }, { x: 0.1, y: 0.9 }], fill: "#ffffff", stroke: "#000000", strokeWidth: 2, closed: true };
    expect(buildRoundedVectorPath(shape, {})).toBe(buildVectorPath(shape));
    const rounded = buildRoundedVectorPath(shape, { topLeft: 80, topRight: 80, bottomRight: 80, bottomLeft: 80 });
    expect(rounded).toContain(" Q ");
    expect(rounded).toContain(" Z");
  });
});
