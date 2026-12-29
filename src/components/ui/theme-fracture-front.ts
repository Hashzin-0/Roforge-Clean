import { backgroundMaskLead, backgroundMaskProgress, type FractureBox, type makeFractureField } from "./theme-fracture-geometry";

export type FractureBackground = {
  box: FractureBox;
  before: string;
  after: string;
};

type Cell = { x: number; y: number; px: number; py: number; tip: number; time: number };

/**
 * This canvas is a page backdrop, never a foreground effect. Each grain is
 * a stencil for the actual incoming page paint, not its own colored particle.
 * Reached pixels stay painted; only the new batch needs to be composited.
 */
export function fractureFront(
  field: ReturnType<typeof makeFractureField>, width: number, height: number,
  backgrounds: readonly FractureBackground[],
) {
  if (!backgrounds.some(p => p.before !== p.after)) return;
  const canvas = document.createElement("canvas");
  canvas.className = "rf-theme-tendrils";
  canvas.setAttribute("aria-hidden", "true");
  const density = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(2_800_000 / (width * height)));
  canvas.width = Math.ceil(width * density);
  canvas.height = Math.ceil(height * density);
  const context = canvas.getContext("2d");
  if (!context) return;
  const ctx = context;
  ctx.scale(canvas.width / width, canvas.height / height);

  const size = Math.max(8, Math.ceil(Math.sqrt(width * height / 18000)));
  const cells: Cell[] = [];
  for (let y = 0; y < height; y += size) for (let x = 0; x < width; x += size) {
    const px = x + size * (.5 + (Math.random() - .5) * .43);
    const py = y + size * (.5 + (Math.random() - .5) * .43);
    cells.push({ x, y, px, py, tip: size * (.52 + Math.random() * .76) * .57, time: field(px, py) });
  }
  cells.sort((a, b) => a.time - b.time);
  const max = Math.max(.001, cells.at(-1)?.time ?? 1);

  function paint(key: "before" | "after") {
    for (const entry of backgrounds) {
      const { left, top, right, bottom } = entry.box;
      if (!entry[key]) continue;
      ctx.fillStyle = entry[key];
      ctx.fillRect(left, top, right - left, bottom - top);
    }
  }
  paint("before");
  document.body.prepend(canvas);
  let pointed = 0, covered = 0, frame = 0;

  function render(progress: number, settling: boolean) {
    const until = progress * max;
    // Settle coverage with a trailing, pocket-by-pocket pass; not a veil
    // painted across the whole page while the other elements are moving.
    const fillUntil = Math.max(0, progress - (settling ? .045 * (1 - progress) / (1 - backgroundMaskLead) : .045)) * max;
    let path: Path2D | undefined;
    if (covered < cells.length && cells[covered].time <= fillUntil) {
      path = new Path2D();
      while (covered < cells.length && cells[covered].time <= fillUntil) {
        const { x, y } = cells[covered++];
        path.rect(x, y, size + .75, size + .75);
      }
    }
    while (pointed < cells.length && cells[pointed].time <= until) {
      const i = pointed++, { px, py, tip } = cells[i];
      if (i < covered) continue;
      path ??= new Path2D();
      path.moveTo(px, py - tip * 1.63);
      path.lineTo(px + tip, py);
      path.lineTo(px, py + tip * 1.63);
      path.lineTo(px - tip, py);
      path.closePath();
    }
    if (!path) return;
    ctx.save();
    ctx.clip(path);
    ctx.clearRect(0, 0, width, height);
    paint("after");
    ctx.restore();
  }

  function start(began: number, settlingAt: number, end: number) {
    const tick = (now: number) => {
      const elapsed = Math.max(0, now - began);
      render(backgroundMaskProgress(elapsed, settlingAt, end), elapsed >= settlingAt);
      if (elapsed < end) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }
  return { start, remove: () => { cancelAnimationFrame(frame); canvas.remove(); } };
}
