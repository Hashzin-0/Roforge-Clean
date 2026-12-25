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
    const stem = Math.pow(Math.max(0, lobe), 6);
    const branch = Math.pow(Math.max(0, Math.cos(theta * arms * 2 + r * 7)), 9) * fork;
    const reach = Math.max(stem, branch * .75);
    return Math.min(1, Math.pow(r, .87) * (.96 - .63 * reach));
  };
}

export function fractureContact(box: FractureBox, point: FracturePoint, field: ReturnType<typeof makeFractureField>) {
  const { left, right, top, bottom } = box;
  const x = Math.max(left, Math.min(right, point.x));
  const y = Math.max(top, Math.min(bottom, point.y));
  const sides: [FractureSide, number][] = [
    ["Top", Math.abs(top - y)], ["Right", Math.abs(right - x)],
    ["Bottom", Math.abs(bottom - y)], ["Left", Math.abs(left - x)],
  ];
  let side = sides.sort((a, b) => a[1] - b[1])[0][0];
  let time = field(x, y);
  // Scan the exposed perimeter, not merely the centre. This also catches a
  // thin tendril touching a long horizontal control near one of its ends.
  const steps = (width: number) => Math.min(36, Math.max(2, Math.ceil(width / 16)));
  const alongX = steps(right - left);
  const alongY = steps(bottom - top);
  for (let i = 0; i <= alongX; i++) {
    const px = left + (right - left) * i / alongX;
    for (const [edge, py] of [["Top", top], ["Bottom", bottom]] as const) {
      const arrival = field(px, py);
      if (arrival < time) { time = arrival; side = edge; }
    }
  }
  for (let i = 0; i <= alongY; i++) {
    const py = top + (bottom - top) * i / alongY;
    for (const [edge, px] of [["Left", left], ["Right", right]] as const) {
      const arrival = field(px, py);
      if (arrival < time) { time = arrival; side = edge; }
    }
  }
  return { time, side };
}

export function fractureQueue(hasBorder: boolean, random = Math.random): FractureLayer[] {
  const layers: FractureLayer[] = hasBorder ? ["border", "surface", "ink"] : ["surface", "ink"];
  // Borders win most draws, but corners, icon ink and surfaces can strike first.
  const start = hasBorder && random() < .58 ? 1 : 0;
  for (let i = layers.length - 1; i > start; i--) {
    const j = start + Math.floor(random() * (i - start + 1));
    [layers[i], layers[j]] = [layers[j], layers[i]];
  }
  return layers;
}
