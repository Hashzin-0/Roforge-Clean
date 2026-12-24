import type { VectorShape } from "./schema";
import { sampleVectorContour } from "./vector-geometry";
export type BooleanMode = "union" | "intersection" | "subtract" | "exclude";
type Point = { x: number; y: number };
const inside = (points: Point[], p: Point) => {
  let result = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i], b = points[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) result = !result;
  }
  return result;
};
function area(points: Point[]): number {
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const next = points[(i + 1) % points.length];
    sum += points[i].x * next.y - next.x * points[i].y;
  }
  return Math.abs(sum) / 2;
}
/**
 * Robust boolean contours are approximated by deterministic marching squares.
 * Samples snap to 256x256 and retain non-destructive source paths separately.
 * This avoids unsafe SVG path execution and does not pretend to be exact CAD geometry.
 */
export function combineVectorShapes(a: VectorShape, b: VectorShape, mode: BooleanMode, grid = 128): VectorShape {
  if (a.closed === false || b.closed === false) throw new Error("Booleanas exigem caminhos fechados.");
  const pa = sampleVectorContour(a, 12), pb = sampleVectorContour(b, 12);
  const insideCompound = (outline: Point[], contours: VectorShape["contours"], point: Point) => {
    let result = inside(outline, point);
    for (const loop of contours ?? []) if (inside(loop, point)) result = !result;
    return result;
  };
  const resolution = Math.max(32, Math.min(256, Math.round(grid)));
  const cells = new Uint8Array(resolution * resolution);
  for (let y = 0; y < resolution; y++) for (let x = 0; x < resolution; x++) {
    const p = { x: (x + 0.5) / resolution, y: (y + 0.5) / resolution };
    const left = insideCompound(pa, a.contours, p), right = insideCompound(pb, b.contours, p);
    cells[y * resolution + x] = Number(mode === "union" ? left || right : mode === "intersection" ?
      left && right : mode === "subtract" ? left && !right : left !== right);
  }
  // Each filled cell contributes boundary edges; shared edges cancel.
  const edges = new Map<string, { a: Point; b: Point }>();
  const key = (p: Point) => p.x + ":" + p.y;
  const addEdge = (p: Point, q: Point) => {
    const forward = key(p) + "|" + key(q), reverse = key(q) + "|" + key(p);
    if (edges.has(reverse)) edges.delete(reverse);
    else edges.set(forward, { a: p, b: q });
  };
  for (let y = 0; y < resolution; y++) for (let x = 0; x < resolution; x++) {
    if (!cells[y * resolution + x]) continue;
    const a = { x: x / resolution, y: y / resolution };
    const b = { x: (x + 1) / resolution, y: y / resolution };
    const c = { x: (x + 1) / resolution, y: (y + 1) / resolution };
    const d = { x: x / resolution, y: (y + 1) / resolution };
    addEdge(a, b); addEdge(b, c); addEdge(c, d); addEdge(d, a);
  }
  const links = new Map<string, Point[]>();
  for (const edge of edges.values()) {
    const p = key(edge.a);
    links.set(p, [...(links.get(p) ?? []), edge.b]);
  }
  const loops: Point[][] = [];
  // Consume directed edges rather than vertices: diagonal contacts may share a point.
  const usedEdges = new Set<string>();
  for (const edge of edges.values()) {
    const start = key(edge.a);
    const startEdge = start + "|" + key(edge.b);
    if (usedEdges.has(startEdge)) continue;
    const points: Point[] = [];
    let from = start, to = edge.b;
    while (true) {
      const edgeId = from + "|" + key(to);
      if (usedEdges.has(edgeId)) break;
      usedEdges.add(edgeId);
      const [x, y] = from.split(":").map(Number);
      points.push({ x, y });
      const nextPosition = key(to);
      if (nextPosition === start) break;
      const options = links.get(nextPosition) ?? [];
      const successor = options.find(point => !usedEdges.has(nextPosition + "|" + key(point)));
      if (!successor || points.length > edges.size) break;
      from = nextPosition;
      to = successor;
    }
    if (points.length >= 3) loops.push(points);
  }
  if (!loops.length) throw new Error("Operação resultou em uma forma vazia.");
  loops.sort((l, r) => area(r) - area(l));
  // Preserve all disjoint regions and holes using even-odd contours.
  const simplify = (loop: Point[]) => {
    const significant = loop.filter((point, index) => {
      const prev = loop[(index - 1 + loop.length) % loop.length];
      const next = loop[(index + 1) % loop.length];
      const dx1 = point.x - prev.x, dy1 = point.y - prev.y;
      const dx2 = next.x - point.x, dy2 = next.y - point.y;
      return Math.abs(dx1 * dy2 - dy1 * dx2) > 1e-10;
    });
    const vertices = significant.length >= 3 ? significant : loop;
    return vertices.filter((_, index) => index % Math.max(1, Math.ceil(vertices.length / 480)) === 0)
      .map(p => ({ x: p.x, y: p.y }));
  };
  if (loops.length > 33) throw new Error("Muitas regiões desconectadas: reduza a complexidade dos caminhos.");
  const [outer, ...inner] = loops.map(simplify);
  return { ...a, kind: "polygon", closed: true, points: outer, ...(inner.length ? { contours: inner } : {}) };
}
