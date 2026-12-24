import type { VectorShape } from "./schema";

export function buildVectorPath(shape: VectorShape): string {
  const points = shape.points;
  if (!points.length) return "";
  const coord = (point: { x: number; y: number }) => (point.x * 1000) + " " + (point.y * 1000);
  let path = "M " + coord(points[0]);
  const appendSegment = (from: typeof points[number], to: typeof points[number]) => {
    if (from.outHandle || to.inHandle) path += " C " + coord(from.outHandle ?? from) + " " + coord(to.inHandle ?? to) + " " + coord(to);
    else path += " L " + coord(to);
  };
  for (let index = 1; index < points.length; index += 1) appendSegment(points[index - 1], points[index]);
  if (shape.closed !== false && points.length > 2) {
    appendSegment(points[points.length - 1], points[0]);
    path += " Z";
  }
  for (const contour of shape.contours ?? []) {
    path += " M " + coord(contour[0]);
    for (let i = 1; i < contour.length; i++) {
      const from = contour[i - 1], to = contour[i];
      if (from.outHandle || to.inHandle) path += " C " + coord(from.outHandle ?? from) + " " + coord(to.inHandle ?? to) + " " + coord(to);
      else path += " L " + coord(to);
    }
    const from = contour[contour.length - 1], to = contour[0];
    if (from.outHandle || to.inHandle) path += " C " + coord(from.outHandle ?? from) + " " + coord(to.inHandle ?? to) + " " + coord(to);
    path += " Z";
  }
  return path;
}

export function isVectorShapeClosed(shape: VectorShape): boolean {
  return shape.closed !== false;
}


export type VectorCornerRadii = {
  topLeft?: number;
  topRight?: number;
  bottomRight?: number;
  bottomLeft?: number;
};

/** Rounds polygon vertices for vector previews and raster export.
 * Paths with Bézier handles retain their authored geometry.
 */
export function buildRoundedVectorPath(shape: VectorShape, radii: VectorCornerRadii): string {
  if ((shape.contours?.length ?? 0) > 0 || shape.closed === false || shape.points.length < 3 ||
      shape.points.some((point) => point.inHandle || point.outHandle)) return buildVectorPath(shape);
  const points = shape.points;
  const centerX = points.reduce((sum, point) => sum + point.x, 0) / points.length;
  const centerY = points.reduce((sum, point) => sum + point.y, 0) / points.length;
  const rounded = points.map((point, index) => {
    const previous = points[(index - 1 + points.length) % points.length];
    const next = points[(index + 1) % points.length];
    const previousLength = Math.hypot(point.x - previous.x, point.y - previous.y);
    const nextLength = Math.hypot(next.x - point.x, next.y - point.y);
    const radius = point.x <= centerX
      ? (point.y <= centerY ? radii.topLeft : radii.bottomLeft)
      : (point.y <= centerY ? radii.topRight : radii.bottomRight);
    const distance = Math.max(0, Math.min(radius ?? 0, previousLength * 0.45, nextLength * 0.45));
    const beforeRatio = previousLength ? distance / previousLength : 0;
    const afterRatio = nextLength ? distance / nextLength : 0;
    return {
      corner: point,
      before: { x: point.x + (previous.x - point.x) * beforeRatio, y: point.y + (previous.y - point.y) * beforeRatio },
      after: { x: point.x + (next.x - point.x) * afterRatio, y: point.y + (next.y - point.y) * afterRatio }
    };
  });
  if (rounded.every((point) => point.before.x === point.corner.x && point.before.y === point.corner.y)) return buildVectorPath(shape);
  const first = rounded[0];
  let path = "M " + first.after.x * 1000 + " " + first.after.y * 1000;
  for (let index = 1; index < rounded.length; index += 1) {
    const point = rounded[index];
    path += " L " + point.before.x * 1000 + " " + point.before.y * 1000;
    path += " Q " + point.corner.x * 1000 + " " + point.corner.y * 1000 + " " + point.after.x * 1000 + " " + point.after.y * 1000;
  }
  path += " L " + first.before.x * 1000 + " " + first.before.y * 1000;
  path += " Q " + first.corner.x * 1000 + " " + first.corner.y * 1000 + " " + first.after.x * 1000 + " " + first.after.y * 1000 + " Z";
  return path;
}

/** Subdivide cubic Bézier segments to a stable polygon contour for editing and operations. */
export function sampleVectorContour(shape: VectorShape, steps = 16): Array<{ x: number; y: number }> {
  const points = shape.points;
  if (!points.length) return [];
  const curve = (a: number, b: number, c: number, d: number, t: number) =>
    (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d;
  const samples: Array<{ x: number; y: number }> = [{ x: points[0].x, y: points[0].y }];
  const count = shape.closed === false ? points.length - 1 : points.length;
  for (let i = 0; i < count; i++) {
    const from = points[i], to = points[(i + 1) % points.length];
    if (from.outHandle || to.inHandle) {
      const cp1 = from.outHandle ?? from, cp2 = to.inHandle ?? to;
      for (let step = 1; step <= steps; step++) {
        const t = step / steps;
        samples.push({ x: curve(from.x, cp1.x, cp2.x, to.x, t),
          y: curve(from.y, cp1.y, cp2.y, to.y, t) });
      }
    } else samples.push({ x: to.x, y: to.y });
  }
  if (shape.closed !== false) samples.pop();
  return samples;
}
