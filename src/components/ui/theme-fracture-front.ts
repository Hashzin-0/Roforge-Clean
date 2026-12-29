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
  const scaleX = canvas.width / width, scaleY = canvas.height / height;
  ctx.scale(scaleX, scaleY);
  // Include antialiasing coverage on both sides of the exact clip.
  const padX = 2 / scaleX, padY = 2 / scaleY;
  const rectangles = backgrounds.map(({ box, before, after }) => ({
    ...box, before, after, width: box.right - box.left, height: box.bottom - box.top,
  }));

  const size = Math.max(8, Math.ceil(Math.sqrt(width * height / 18000)));
  const cells: Cell[] = [];
  for (let y = 0; y < height; y += size) for (let x = 0; x < width; x += size) {
    const px = x + size * (.5 + (Math.random() - .5) * .43);
    const py = y + size * (.5 + (Math.random() - .5) * .43);
    cells.push({ x, y, px, py, tip: size * (.52 + Math.random() * .76) * .57, time: field(px, py) });
  }
  cells.sort((a, b) => a.time - b.time);
  const max = Math.max(.001, cells.at(-1)?.time ?? 1);

  function paint(key: "before" | "after", clip?: FractureBox) {
    for (const entry of rectangles) {
      const { left, top, right, bottom } = entry;
      if (!entry[key] || (clip && (left >= clip.right || right <= clip.left || top >= clip.bottom || bottom <= clip.top))) continue;
      ctx.fillStyle = entry[key];
      ctx.fillRect(left, top, entry.width, entry.height);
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
    let left = width, top = height, right = 0, bottom = 0;
    const include = (l: number, t: number, r: number, b: number) => {
      left = Math.min(left, l);
      top = Math.min(top, t);
      right = Math.max(right, r);
      bottom = Math.max(bottom, b);
    };
    if (covered < cells.length && cells[covered].time <= fillUntil) {
      path = new Path2D();
      while (covered < cells.length && cells[covered].time <= fillUntil) {
        const { x, y } = cells[covered++];
        path.rect(x, y, size + .75, size + .75);
        include(x, y, x + size + .75, y + size + .75);
      }
    }
    while (pointed < cells.length && cells[pointed].time <= until) {
      const i = pointed++, { px, py, tip } = cells[i];
      if (i < covered) continue;
      path ??= new Path2D();
      const tipY = tip * 1.63;
      path.moveTo(px, py - tipY);
      path.lineTo(px + tip, py);
      path.lineTo(px, py + tipY);
      path.lineTo(px - tip, py);
      path.closePath();
      include(px - tip, py - tipY, px + tip, py + tipY);
    }
    if (!path) return;
    ctx.save();
    ctx.clip(path);
    const clip = {
      left: Math.max(0, left - padX), top: Math.max(0, top - padY),
      right: Math.min(width, right + padX), bottom: Math.min(height, bottom + padY),
    };
    // Preserve the original nonzero path and ordered paint stack. Just avoid
    // clearing the full buffer or issuing paints outside its padded extent.
    ctx.clearRect(clip.left, clip.top, clip.right - clip.left, clip.bottom - clip.top);
    paint("after", clip);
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
