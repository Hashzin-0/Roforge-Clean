export type FracturePoint = { x: number; y: number };
export type FractureBox = { left: number; top: number; right: number; bottom: number };
export type FractureLayer = "border" | "surface" | "ink";
export type FractureSide = "Top" | "Right" | "Bottom" | "Left";

export function fractureBounds(point: FracturePoint, width: number, height: number) {
  const origin = {
    x: Math.max(0, Math.min(width, point.x)),
    y: Math.max(0, Math.min(height, point.y)),
  };
  return {
    origin,
    radius: Math.hypot(Math.max(origin.x, width - origin.x), Math.max(origin.y, height - origin.y)) || 1,
  };
}

// Both the diamond front and element contact query this same twisted, branching
// field. Changing the seed rotates the stems, forks and speeds between pulls.
export function makeFractureField(point: FracturePoint, width: number, height: number, random = Math.random) {
  const { origin, radius } = fractureBounds(point, width, height);
  const rotation = random() * Math.PI * 2;
  const twist = (random() - .5) * 2.7;
  const arms = 4 + Math.floor(random() * 3);
  const split = .42 + random() * .21;
  return (x: number, y: number) => {
    const dx = x - origin.x;
    const dy = y - origin.y;
    const r = Math.hypot(dx, dy) / radius;
    const theta = Math.atan2(dy, dx) + rotation + twist * r;
    const lobe = Math.cos(theta * arms + .49 * Math.sin(theta * 3 + r * 8));
    const fork = Math.max(0, Math.min(1, (r - split) * 4));
    const stem = Math.pow(Math.max(0, lobe), 11);
    const branch = Math.pow(Math.max(0, Math.cos(theta * arms * 2 + r * 7)), 16) * fork;
    const reach = Math.max(stem, branch * .75);
    return Math.min(1, Math.pow(r, .87) * (.96 - .63 * reach));
  };
}

const perimeterSteps = (length: number) => Math.min(36, Math.max(2, Math.ceil(length / 16)));

export function fractureContact(box: FractureBox, point: FracturePoint, field: ReturnType<typeof makeFractureField>) {
  const { left, right, top, bottom } = box;
  const x = Math.max(left, Math.min(right, point.x));
  const y = Math.max(top, Math.min(bottom, point.y));
  // Keep the previous stable tie break (top, right, bottom, left).
  let side: FractureSide = "Top";
  let distance = Math.abs(top - y);
  const toRight = Math.abs(right - x), toBottom = Math.abs(bottom - y), toLeft = Math.abs(left - x);
  if (toRight < distance) { distance = toRight; side = "Right"; }
  if (toBottom < distance) { distance = toBottom; side = "Bottom"; }
  if (toLeft < distance) side = "Left";
  let time = field(x, y), hitX = x, hitY = y;
  // Traverse the same exposed perimeter, in the same evaluation order and
  // at the same coordinates; don't allocate edge tuples or trial points.
  const width = right - left, height = bottom - top;
  const alongX = perimeterSteps(width), alongY = perimeterSteps(height);
  for (let i = 0; i <= alongX; i++) {
    const px = left + width * i / alongX;
    const arrivalTop = field(px, top), arrivalBottom = field(px, bottom);
    if (arrivalTop < time) { time = arrivalTop; side = "Top"; hitX = px; hitY = top; }
    if (arrivalBottom < time) { time = arrivalBottom; side = "Bottom"; hitX = px; hitY = bottom; }
  }
  for (let i = 0; i <= alongY; i++) {
    const py = top + height * i / alongY;
    const arrivalLeft = field(left, py), arrivalRight = field(right, py);
    if (arrivalLeft < time) { time = arrivalLeft; side = "Left"; hitX = left; hitY = py; }
    if (arrivalRight < time) { time = arrivalRight; side = "Right"; hitX = right; hitY = py; }
  }
  return { time, side, point: { x: hitX, y: hitY } };
}

function orderFractureLayers(input: readonly FractureLayer[], random: () => number) {
  const layers = [...input];
  if (layers.length < 2) return layers;
  const weight = (layer: FractureLayer) => layer === "border" ? 1.12 : 1;
  let ticket = random() * layers.reduce((total, layer) => total + weight(layer), 0);
  const selected = layers.findIndex(layer => (ticket -= weight(layer)) < 0);
  const [first] = layers.splice(Math.max(0, selected), 1);
  if (layers.length === 2 && random() < .5) layers.reverse();
  return [first, ...layers];
}

export function fractureQueue(hasBorder: boolean, random = Math.random): FractureLayer[] {
  return orderFractureLayers(hasBorder ? ["border", "surface", "ink"] : ["surface", "ink"], random);
}

export const fractureSpeeds = [160, 255, 380] as const;

export function fractureTimeline(layers: readonly FractureLayer[], arrival: number, random = Math.random) {
  const speed = fractureSpeeds[Math.min(2, Math.floor(random() * 3))];
  let start = arrival;
  return orderFractureLayers(layers, random).map(layer => {
    const duration = Math.round(speed * (layer === "border" ? .72 : layer === "ink" ? .87 : 1));
    const phase = { layer, start, end: start + duration };
    start += Math.round(duration * .62);
    return phase;
  });
}

export function localFracture(box: FractureBox, source: FracturePoint) {
  const x = Math.max(0, Math.min(box.right - box.left, source.x - box.left));
  const y = Math.max(0, Math.min(box.bottom - box.top, source.y - box.top));
  const radius = Math.hypot(Math.max(x, box.right - box.left - x), Math.max(y, box.bottom - box.top - y)) + 2;
  return { x, y, radius };
}

export const backgroundMaskLead = .64;

// Before settling, only the leading branches can tint the background.
// Their pockets finish filling after the final component has changed.
export function backgroundMaskProgress(elapsed: number, settlingAt: number, end: number) {
  if (elapsed <= 0) return 0;
  if (elapsed >= end) return 1;
  if (elapsed <= settlingAt) return backgroundMaskLead * elapsed / Math.max(1, settlingAt);
  const tail = (elapsed - settlingAt) / Math.max(1, end - settlingAt);
  return backgroundMaskLead + (1 - backgroundMaskLead) * (tail * (2 - tail));
}
