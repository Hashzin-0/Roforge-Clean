import type { makeFractureField } from "./theme-fracture-geometry";

type Spectrum = readonly [string, string, string, string];
const ANGLES = 9;
const TILE = 40;

// Rasterize the repeated diamond geometry once. Canvas draws every original
// particle with its own time, scale, hue and alpha, without rebuilding paths.
function diamondAtlas(spectrum: Spectrum) {
  const atlas = document.createElement("canvas");
  atlas.width = TILE * ANGLES;
  atlas.height = TILE * spectrum.length;
  const ctx = atlas.getContext("2d");
  if (!ctx) return;
  for (let c = 0; c < spectrum.length; c++) for (let a = 0; a < ANGLES; a++) {
    const x = (a + .5) * TILE, y = (c + .5) * TILE;
    const side = 12, skew = (a / (ANGLES - 1) - .5) * .51 * side;
    ctx.fillStyle = spectrum[c];
    ctx.beginPath();
    ctx.moveTo(x + skew, y - side * 1.46);
    ctx.lineTo(x + side, y + skew);
    ctx.lineTo(x - skew, y + side * 1.46);
    ctx.lineTo(x - side, y - skew);
    ctx.closePath();
    ctx.fill();
  }
  return atlas;
}

export function fractureFront(
  field: ReturnType<typeof makeFractureField>, width: number, height: number, spectrum: Spectrum,
) {
  const canvas = document.createElement("canvas");
  canvas.className = "rf-theme-tendrils";
  canvas.setAttribute("aria-hidden", "true");
  const density = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(2_800_000 / (width * height)));
  canvas.width = Math.ceil(width * density);
  canvas.height = Math.ceil(height * density);
  const ctx = canvas.getContext("2d");
  const atlas = diamondAtlas(spectrum);
  if (!ctx || !atlas) return;
  ctx.scale(density, density);

  const size = Math.max(8, Math.ceil(Math.sqrt(width * height / 18000)));
  const cells: { x: number; y: number; time: number; grain: number; angle: number }[] = [];
  for (let row = 0, y = 0; y < height + size; row++, y += size) {
    for (let x = (row % 2) * size / 2; x < width + size; x += size) {
      const px = x + (Math.random() - .5) * size * .43;
      const py = y + (Math.random() - .5) * size * .43;
      cells.push({ x: px, y: py, time: field(px, py), grain: .52 + Math.random() * .76, angle: Math.round(Math.random() * (ANGLES - 1)) });
    }
  }
  cells.sort((a, b) => a.time - b.time);
  document.body.append(canvas);
  let from = 0, to = 0, frame = 0;
  let dirty: [number, number, number, number] | undefined;
  function render(progress: number, fade: number) {
    if (!ctx || !atlas) return;
    if (dirty) {
      const [l, t, r, b] = dirty;
      ctx.clearRect(l, t, r - l, b - t);
    }
    while (from < cells.length && cells[from].time < progress - .17) from++;
    to = Math.max(from, to);
    while (to < cells.length && cells[to].time < progress + .026) to++;
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
    for (let i = from; i < to; i++) {
      const { x, y, time, grain, angle } = cells[i];
      const d = progress - time;
      const energy = d < 0 ? (1 + d / .026) * .77 : Math.max(0, 1 - d / .17) ** 2;
      if (energy * grain < .12) continue;
      const half = TILE / 24 * size * .52 * energy * grain;
      const color = Math.min(3, Math.floor(energy * grain * 3.3));
      ctx.globalAlpha = fade * energy * .84;
      ctx.drawImage(atlas, angle * TILE, color * TILE, TILE, TILE, x - half, y - half, half * 2, half * 2);
      l = Math.min(l, x - half); t = Math.min(t, y - half);
      r = Math.max(r, x + half); b = Math.max(b, y + half);
    }
    dirty = Number.isFinite(l) ? [Math.floor(l) - 1, Math.floor(t) - 1, Math.ceil(r) + 1, Math.ceil(b) + 1] : undefined;
  }
  function start(duration: number) {
    const began = performance.now();
    const tick = (now: number) => {
      const progress = Math.max(0, (now - began) / duration);
      render(progress, Math.min(1, (1.17 - progress) / .19));
      if (progress < 1.17) frame = requestAnimationFrame(tick);
      else canvas.remove();
    };
    frame = requestAnimationFrame(tick);
  }

  return { start, remove: () => { cancelAnimationFrame(frame); canvas.remove(); } };
}
