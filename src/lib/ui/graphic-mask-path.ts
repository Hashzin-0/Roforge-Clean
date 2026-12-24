import { z } from "zod";

/** Independent authoring shape expressed in normalized coordinates. */
const coordinate = z.object({ x: z.number().finite().min(0).max(1), y: z.number().finite().min(0).max(1) }).strict();
const point = coordinate.extend({ inHandle: coordinate.optional(), outHandle: coordinate.optional() }).strict();
export const GraphicMaskPathSchema = z.object({
  points: z.array(point).min(3).max(512),
  contours: z.array(z.array(point).min(3).max(512)).max(32).default([]),
}).strict();
export type GraphicMaskPath = z.infer<typeof GraphicMaskPathSchema>;

export function maskPathSvg(shape: GraphicMaskPath, width: number, height: number): string {
  const segment = (p: { x: number; y: number }) => `${p.x * width} ${p.y * height}`;
  const loop = (points: GraphicMaskPath["points"]) => {
    let path = "M " + segment(points[0]);
    for (let i = 1; i <= points.length; i++) {
      const a = points[i - 1], b = points[i % points.length];
      if (a.outHandle || b.inHandle) path += " C " + segment(a.outHandle ?? a) + " " + segment(b.inHandle ?? b) + " " + segment(b);
      else path += " L " + segment(b);
    }
    return path + " Z";
  };
  return [loop(shape.points), ...shape.contours.map(loop)].join(" ");
}
export function clipGraphicMask(context: CanvasRenderingContext2D, mask: GraphicMaskPath, width: number, height: number): void {
  const path = new Path2D(maskPathSvg(mask,width,height));
  context.clip(path, "evenodd");
}

/** SVG masks scale with their element, unlike CSS clip-path path() pixel units. */
export function maskPreviewImage(mask: GraphicMaskPath): string {
  const d = maskPathSvg(mask, 1000, 1000);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000" preserveAspectRatio="none"><path d="${d}" fill="#fff" fill-rule="evenodd"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
