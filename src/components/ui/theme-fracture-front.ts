import type { makeFractureField } from "./theme-fracture-geometry";
import type { SiteTheme } from "./theme-preference";

const palette = {
  light: ["#80300d", "#ee6b20", "#ffaf66", "#ffe0ae"],
  dark: ["#613956", "#a45550", "#ee8254", "#ffc186"],
} as const;

export function fractureFront(
  field: ReturnType<typeof makeFractureField>, width: number, height: number, theme: SiteTheme,
) {
  const canvas = document.createElement("canvas");
  canvas.className = "rf-theme-tendrils";
  canvas.setAttribute("aria-hidden", "true");
  const density = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(2_800_000 / (width * height)));
  canvas.width = Math.ceil(width * density);
  canvas.height = Math.ceil(height * density);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.scale(density, density);

  const size = Math.max(8, Math.ceil(Math.sqrt(width * height / 18000)));
  const cells: { x: number; y: number; time: number; grain: number; angle: number }[] = [];
  for (let row = 0, y = 0; y < height + size; row++, y += size) {
    for (let x = (row % 2) * size / 2; x < width + size; x += size) {
      const px = x + (Math.random() - .5) * size * .43;
      const py = y + (Math.random() - .5) * size * .43;
      cells.push({ x: px, y: py, time: field(px, py), grain: .52 + Math.random() * .76, angle: (Math.random() - .5) * .51 });
    }
  }
  cells.sort((a, b) => a.time - b.time);
  document.body.append(canvas);
  let from = 0;
  let frame = 0;
  let began = 0;
  const spectrum = palette[theme];
  function render(progress: number, fade: number) {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    // A long sparse tail and dense diamond tips, no opaque screen cover.
    while (from < cells.length && cells[from].time < progress - .17) from++;
    for (let i = from; i < cells.length && cells[i].time < progress + .026; i++) {
      const { x, y, time, grain, angle } = cells[i];
      const d = progress - time;
      const energy = d < 0 ? (1 + d / .026) * .77 : Math.pow(Math.max(0, 1 - d / .17), 2);
      if (energy * grain < .12) continue;
      const edge = size * .52 * energy * grain;
      const skew = angle * edge;
      ctx.globalAlpha = fade * energy * .84;
      ctx.fillStyle = spectrum[Math.min(3, Math.floor(energy * grain * 3.3))];
      ctx.beginPath();
      ctx.moveTo(x + skew, y - edge * 1.46);
      ctx.lineTo(x + edge, y + skew);
      ctx.lineTo(x - skew, y + edge * 1.46);
      ctx.lineTo(x - edge, y - skew);
      ctx.closePath();
      ctx.fill();
    }
  }
  function start(duration: number) {
    began = performance.now();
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
