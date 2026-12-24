export type PreviewSpriteRect = { x: number; y: number; width: number; height: number };
export type PreviewSpritePlacement = { left: number; top: number; width: number; height: number };
export function previewSpritePlacement(
  natural: { width: number; height: number },
  target: { width: number; height: number },
  selection: PreviewSpriteRect,
  mode: string
): PreviewSpritePlacement {
  const sw = selection.width > 0 ? selection.width : natural.width;
  const sh = selection.height > 0 ? selection.height : natural.height;
  if (!sw || !sh || !natural.width || !natural.height) return { left: 0, top: 0, width: target.width, height: target.height };
  const x = selection.width > 0 ? selection.x : 0;
  const y = selection.height > 0 ? selection.y : 0;
  const ratioX = target.width / sw;
  const ratioY = target.height / sh;
  const ratio = mode === "Fit" ? Math.min(ratioX, ratioY) : mode === "Crop" ? Math.max(ratioX, ratioY) : 1;
  const sx = mode === "Stretch" ? ratioX : ratio;
  const sy = mode === "Stretch" ? ratioY : ratio;
  return {
    left: (target.width - sw * sx) / 2 - x * sx,
    top: (target.height - sh * sy) / 2 - y * sy,
    width: natural.width * sx,
    height: natural.height * sy
  };
}
export type PreviewSlice = { top: number; right: number; bottom: number; left: number };
export function previewSliceEdges(natural: {width: number;height: number}, bounds: {min:{x:number;y:number};max:{x:number;y:number}}, scale: number): PreviewSlice {
  return {
    top: Math.max(0, bounds.min.y * scale),
    right: Math.max(0, (natural.width - bounds.max.x) * scale),
    bottom: Math.max(0, (natural.height - bounds.max.y) * scale),
    left: Math.max(0, bounds.min.x * scale)
  };
}
/** SVG feColorMatrix multiplies RGB channels without modifying source transparency. */
export function imageTintMatrix(tint: {r:number;g:number;b:number}): string {
  return [tint.r,0,0,0,0,0,tint.g,0,0,0,0,0,tint.b,0,0,0,0,0,1,0].join(" ");
}
