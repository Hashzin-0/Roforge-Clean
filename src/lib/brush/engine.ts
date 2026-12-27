import { BRUSH_BEHAVIOR, selectedBrushVariants, type BrushPresetId } from "./presets";

export type BrushPoint = { x: number; y: number; pressure: number };
export type BrushSettings = {
  preset: BrushPresetId;
  selectedVariants: number[]; distribution: "stroke" | "stamp"; autoAlternate: boolean; activeVariant: number;
  size: number; opacity: number; spacing: number; scatter: number;
  rotation: number; sizeJitter: number; variation: "cycle" | "random";
  color: string; followStroke: boolean; pressure: boolean; sound: boolean;
};
export const DEFAULT_BRUSH: BrushSettings = {
  preset: "soft", selectedVariants: [0, 1, 2, 3, 4], distribution: "stroke", autoAlternate: true, activeVariant: 0, size: 48, opacity: 0.8, spacing: 0.22, scatter: 0,
  rotation: 0, sizeJitter: 0, variation: "cycle", color: "#ff8738",
  followStroke: false, pressure: true, sound: true
};
export type BrushStamp = BrushPoint & { angle: number; scale: number; variant: number };
export type BrushSampler = { last: BrushPoint | null; carry: number; index: number; seed: number; strokeIndex: number; chosen: number | null };
export function createSampler(seed = 1, strokeIndex = 0): BrushSampler {
  return { last: null, carry: 0, index: 0, seed: seed >>> 0, strokeIndex, chosen: null };
}
function random(state: BrushSampler) {
  state.seed = (Math.imul(state.seed, 1664525) + 1013904223) >>> 0;
  return state.seed / 4294967296;
}
export function sampleBrush(state: BrushSampler, point: BrushPoint, settings: BrushSettings, variants: number): BrushStamp[] {
  if (![point.x, point.y, point.pressure].every(Number.isFinite)) return [];
  const stamps: BrushStamp[] = [];
  const available = selectedBrushVariants(settings.selectedVariants, Math.max(1, Math.floor(variants) || 1));
  const count = available.length;
  const texture = BRUSH_BEHAVIOR[settings.preset] === "texture";
  if (!texture && state.last) return stamps;
  const emit = (p: BrushPoint, direction: number) => {
    const index = state.index++;
    const offset = settings.scatter * settings.size;
    const a = random(state) * Math.PI * 2;
    const radius = random(state) * offset;
    if (state.chosen === null) state.chosen = !settings.autoAlternate
      ? (available.includes(settings.activeVariant) ? settings.activeVariant : available[0])
      : settings.variation === "random" ? available[Math.floor(random(state) * count)] : available[state.strokeIndex % count];
    const variant = !texture || !settings.autoAlternate || settings.distribution === "stroke" ? state.chosen :
      settings.variation === "random" ? available[Math.floor(random(state) * count)] : available[index % count];
    stamps.push({ ...p, x: p.x + Math.cos(a) * radius, y: p.y + Math.sin(a) * radius,
      angle: settings.rotation + (settings.followStroke ? direction : 0),
      scale: Math.max(0.1, 1 - random(state) * settings.sizeJitter),
      variant });
  };
  if (!state.last) { state.last = point; emit(point, 0); return stamps; }
  const start = state.last;
  const dx = point.x - start.x, dy = point.y - start.y, distance = Math.hypot(dx, dy);
  const step = Math.max(1, settings.size * settings.spacing);
  if (distance > 0) {
    let next = step - state.carry;
    const direction = Math.atan2(dy, dx) * 180 / Math.PI;
    // Bound work for discontinuous pointer events.
    for (; next <= distance && stamps.length < 4096; next += step) {
      const t = next / distance;
      emit({ x: start.x + dx * t, y: start.y + dy * t, pressure: start.pressure + (point.pressure - start.pressure) * t }, direction);
    }
    state.carry = (state.carry + distance) % step;
  }
  state.last = point;
  return stamps;
}
export type Cell = { x: number; y: number; width: number; height: number };
// Transparent rows and columns separate sprite-sheet cells. Opaque images remain one stamp.
export function detectBrushCells(alpha: Uint8ClampedArray, width: number, height: number): Cell[] {
  if (width < 1 || height < 1 || alpha.length !== width * height) return [];
  const rows = new Uint8Array(height), cols = new Uint8Array(width);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (alpha[y * width + x] > 16) { rows[y] = 1; cols[x] = 1; }
  }
  const ranges = (values: Uint8Array): [number, number][] => {
    const result: [number, number][] = [];
    let start = -1;
    for (let i = 0; i <= values.length; i++) {
      if (i < values.length && values[i]) { if (start < 0) start = i; }
      else if (start >= 0) { result.push([start, i]); start = -1; }
    }
    return result;
  };
  const xs = ranges(cols), ys = ranges(rows);
  if (!xs.length || !ys.length) return [];
  if (xs.length * ys.length > 32) return [{ x: 0, y: 0, width, height }];
  const cells: Cell[] = [];
  for (const [top, bottom] of ys) for (const [left, right] of xs) {
    let occupied = false;
    for (let y = top; y < bottom && !occupied; y++) for (let x = left; x < right; x++) {
      if (alpha[y * width + x] > 16) { occupied = true; break; }
    }
    if (occupied) cells.push({ x: left, y: top, width: right - left, height: bottom - top });
  }
  return cells;
}

export function stepBrushVariant(settings: BrushSettings, count: number, direction: number): BrushSettings {
  const available = selectedBrushVariants(settings.selectedVariants, count);
  if (!available.length) return { ...settings, autoAlternate: false };
  const choices = available.length === 1 ? Array.from({ length: count }, (_, i) => i) : available;
  const index = Math.max(0, choices.indexOf(settings.activeVariant));
  const activeVariant = choices[(index + direction + choices.length) % choices.length];
  return { ...settings, autoAlternate: false, activeVariant, selectedVariants: available.length === 1 ? [activeVariant] : available };
}

export function chooseBrushPreset(settings: BrushSettings, preset: BrushPresetId, importedCount = 0): BrushSettings {
  const isDirectional = preset === "fur";
  const organic = isDirectional || preset === "grass" || preset === "smoke" || preset === "cloud";
  const count = preset === "custom" ? importedCount : 5;
  return {...settings, preset, selectedVariants: count ? [0] : [], activeVariant: 0,
    autoAlternate: false, distribution: "stroke", followStroke: isDirectional,
    scatter: organic ? .08 : 0, sizeJitter: organic ? .19 : 0, rotation: 0,
    spacing: organic ? .59 : preset === "splatter" ? .62 : DEFAULT_BRUSH.spacing };
}

export function addBrushPathPoint(points: BrushPoint[], next: BrushPoint, limit = 1200): boolean {
  const last = points[points.length - 1];
  if (last && Math.hypot(next.x - last.x, next.y - last.y) < 0.85) return false;
  if (points.length >= limit) {
    // Preserve the start/end and coarsen older input rather than freezing a long gesture.
    const half = Math.floor(points.length / 2);
    for (let read=2,write=1;read<half;read+=2,write++) points[write]=points[read];
    points.splice(Math.ceil(half/2), Math.floor(half/2));
  }
  points.push(next);
  return true;
}

export function orientBrushObject(origin: BrushStamp, cursor: BrushPoint, preset: BrushPresetId): BrushStamp {
  const dx=cursor.x-origin.x,dy=cursor.y-origin.y;
  if(Math.hypot(dx,dy)<4)return origin;
  const rest=preset==="feather"||preset==="leaf"||preset==="petal"?-45:-90;
  return {...origin,angle:origin.angle+Math.atan2(dy,dx)*180/Math.PI-rest};
}
