import type { VectorShape } from "./schema";

export type VectorControlKind = "vertex" | "inHandle" | "outHandle";
export type VectorControlPosition = { x: number; y: number };
const clamp = (value: number) => Math.max(0, Math.min(1, value));

/** Move exactly one selected vertex/control. Every unrelated vertex retains its authored coordinates. */
export function moveVectorControl(shape: VectorShape, index: number, kind: VectorControlKind,
  position: VectorControlPosition): VectorShape {
  if (!Number.isInteger(index) || index < 0 || index >= shape.points.length ||
      !Number.isFinite(position.x) || !Number.isFinite(position.y)) return shape;
  const point = shape.points[index];
  const next = { x: clamp(position.x), y: clamp(position.y) };
  const updated = kind === "vertex" ? (() => {
    const dx = next.x - point.x;
    const dy = next.y - point.y;
    return {
      ...point, ...next,
      ...(point.inHandle ? { inHandle: { x: clamp(point.inHandle.x + dx), y: clamp(point.inHandle.y + dy) } } : {}),
      ...(point.outHandle ? { outHandle: { x: clamp(point.outHandle.x + dx), y: clamp(point.outHandle.y + dy) } } : {})
    };
  })() : { ...point, [kind]: next };
  return { ...shape, points: shape.points.map((item, i) => i === index ? updated : item) };
}
