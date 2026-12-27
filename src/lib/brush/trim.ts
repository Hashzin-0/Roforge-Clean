export type TrimBrushId = "rope" | "stitch" | "ribbon" | "lace" | "circuit";
type TrimPoint = { x: number; y: number; pressure: number };
type XY = Pick<TrimPoint, "x" | "y">;
export type TrimFrame = TrimPoint & { s: number; nx: number; ny: number };

const CAP = 1200;
const TAU = Math.PI * 2;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const scalePressure = (p: number) => .36 + .64 * clamp(p, 0, 1);
const delta = (a: XY, b: XY) => Math.hypot(b.x - a.x, b.y - a.y);

/** Resample by travelled distance, with smoothed local normals; oversize strokes use a bounded pitch. */
export function sampleTrimPath(points: readonly TrimPoint[], pitch: number): TrimFrame[] {
  const vertices: (TrimPoint & { s: number })[] = [];
  let length = 0;
  for (const p of points) {
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || Math.max(Math.abs(p.x), Math.abs(p.y)) > 1e7) continue;
    const last = vertices.at(-1);
    const pressure = Number.isFinite(p.pressure) ? clamp(p.pressure, 0, 1) : .5;
    if (last) {
      const d = delta(last, p);
      if (d < .0001) { last.pressure = pressure; continue; }
      length += d;
    }
    vertices.push({ x: p.x, y: p.y, pressure, s: length });
  }
  if (vertices.length < 2) return vertices.map(p => ({ ...p, nx: 0, ny: 1 }));
  const step = Math.max(Number.isFinite(pitch) ? pitch : 1, .75, length / (CAP - 1));
  const intervals = Math.min(CAP - 1, Math.ceil(length / step));
  const frames: TrimFrame[] = [];
  let index = 1;
  for (let i = 0; i <= intervals; i++) {
    const s = i === intervals ? length : i * step;
    while (index < vertices.length - 1 && s > vertices[index].s) index++;
    const a = vertices[index - 1], b = vertices[index];
    const t = (s - a.s) / (b.s - a.s);
    frames.push({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), pressure: mix(a.pressure, b.pressure, t), s, nx: 0, ny: 1 });
  }
  for (let i = 0; i < frames.length; i++) {
    const center = frames[i];
    const before = frames[Math.max(0, i - 2)], after = frames[Math.min(frames.length - 1, i + 2)];
    const span = delta(before, after);
    const fallback = frames[Math.max(0, i - 1)];
    center.nx = span > .001 ? -(after.y - before.y) / span : fallback.nx;
    center.ny = span > .001 ? (after.x - before.x) / span : fallback.ny;
  }
  return frames;
}

/** Binary lookup for exact arc positions (e.g. regularly spaced stitches around bends). */
function at(frames: readonly TrimFrame[], s: number): TrimFrame {
  if (s <= 0) return frames[0];
  if (s >= frames[frames.length - 1].s) return frames[frames.length - 1];
  let l = 0, r = frames.length - 1;
  while (r - l > 1) {
    const m = (l + r) >> 1;
    if (frames[m].s < s) l = m; else r = m;
  }
  const a = frames[l], b = frames[r];
  const t = (s - a.s) / (b.s - a.s), nx = mix(a.nx, b.nx, t), ny = mix(a.ny, b.ny, t);
  const norm = Math.hypot(nx, ny);
  return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), pressure: mix(a.pressure, b.pressure, t), s,
    nx: norm > .001 ? nx / norm : a.nx, ny: norm > .001 ? ny / norm : a.ny };
}

const offset = (p: TrimFrame, d: number): XY => ({ x: p.x + p.nx * d, y: p.y + p.ny * d });
function line(ctx: CanvasRenderingContext2D, points: readonly XY[]) {
  if (!points.length) return;
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
}
function band(ctx: CanvasRenderingContext2D, frames: readonly TrimFrame[], left: (p: TrimFrame) => number, right: (p: TrimFrame) => number) {
  const a = frames.map(p => offset(p, left(p))), b = frames.map(p => offset(p, right(p))).reverse();
  ctx.beginPath(); line(ctx, a.concat(b)); ctx.closePath(); ctx.fill();
}

export function drawTrim(
  ctx: CanvasRenderingContext2D, id: TrimBrushId, points: readonly TrimPoint[], size: number,
  variant: number, color: string, opacity: number,
): void {
  if (!Number.isFinite(size) || !Number.isFinite(opacity) || size <= 0 || opacity <= 0) return;
  const w = clamp(size, .5, 500);
  const v = Number.isFinite(variant) ? clamp(Math.floor(variant), 0, 4) : 0;
  const tap = points.length===1 ? points[0] : null;
  const input = tap ? [{...tap,x:tap.x-w*.34},{...tap,x:tap.x+w*.34}] : points;
  const frames = sampleTrimPath(input, Math.max(.85, w / 11));
  if (!frames.length) return;
  const length = frames[frames.length - 1].s;
  const radius = (p: TrimFrame) => w * .42 * scalePressure(p.pressure);
  ctx.save();
  try {
    const alpha = ctx.globalAlpha * clamp(opacity, 0, 1);
    const stroke = (width: number, paint: string, strength=1) => {
      ctx.lineWidth = Math.max(.35, width); ctx.strokeStyle = paint; ctx.globalAlpha = alpha * strength; ctx.stroke();
    };
    const fill = (paint: string, strength=1) => { ctx.fillStyle = paint; ctx.globalAlpha = alpha * strength; };
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    if (frames.length === 1) {
      const p = frames[0], r = radius(p) * (id === "circuit" ? .52 : .37);
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); fill(color); ctx.fill(); return;
    }
    const interval = (n: number) => Math.max(1.9, w * n, length / 350);
    if (id === "ribbon") {
      const period = interval(1.65 + v * .36);
      const sway = (p: TrimFrame) => .22 * Math.sin(p.s * TAU / period);
      const edge = (p: TrimFrame, side: number) => radius(p) * (side * (.75 + v * .035) + sway(p));
      fill(color); band(ctx, frames, p => edge(p, -1), p => edge(p, 1));
      fill("#23162b", .26); band(ctx, frames, p => edge(p, 1), p => edge(p, .26));
      fill("#fff8e9", .38); band(ctx, frames, p => edge(p, -.72), p => edge(p, -.56));
      ctx.beginPath(); line(ctx, frames.map(p => offset(p, edge(p, -1)))); stroke(w * .025, "#fff4ea", .52);
    } else if (id === "rope") {
      const pitch = interval(.89 + .09 * v), strands = v === 3 || v === 4 ? 3 : 2;
      fill(color); band(ctx, frames, p => -radius(p)*.75, p => radius(p)*.75);
      const filaments = (j: number, relief=0) => frames.map(p => offset(p, radius(p) * ((.55 + v*.025) * Math.sin(p.s * TAU / pitch + j*TAU/strands) + relief)));
      for (let j = 0; j < strands; j++) {
        ctx.beginPath(); line(ctx, filaments(j)); stroke(w * .18, "#291a24", .56);
        ctx.beginPath(); line(ctx, filaments(j,-.055)); stroke(w * .105, color, .95);
        ctx.beginPath(); line(ctx, filaments(j,-.13)); stroke(w * .031, "#fff1d7", .68);
      }
      const arch = pitch / strands / 2;
      for (let j = 0; j < strands; j++) {
        ctx.beginPath();
        for (let s = pitch * (.25 - j / strands); s < length; s += pitch) {
          if (s + arch < 0) continue;
          const under = [clamp(s - arch,0,length),clamp(s,0,length),clamp(s + arch,0,length)].map(a => {
            const p = at(frames,a); return offset(p,radius(p)*((.55+v*.025)*Math.sin(a*TAU/pitch+j*TAU/strands)-.04));
          });
          line(ctx, under);
        }
        stroke(w * .055, "#fff1d7", .67);
      }
    } else if (id === "stitch") {
      const pitch = interval(.76 + v * .11);
      const dash = Math.min(length, pitch * (.58 + v*.055));
      const crossing = v === 1 || v === 3;
      for (const highlight of [false, true]) {
        ctx.beginPath();
        for (let s = 0, n = 0; s < length; s += pitch, n++) {
          const a = at(frames, s), b = at(frames, Math.min(length, s + dash));
          const d = radius(a) * (v === 0 ? .08 : .34);
          const side = n % 2 ? 1 : -1, relief = highlight ? -.075 * radius(a) : 0;
          const p = offset(a, relief + (v ? d * side : 0)), q = offset(b, relief - (v ? d * side : 0));
          ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);
          if (crossing) {
            const r = offset(a,relief-d*side), f = offset(b,relief+d*side);
            ctx.moveTo(r.x,r.y);ctx.lineTo(f.x,f.y);
          }
        }
        stroke(w * (highlight ? .074 : .15), highlight ? "#fff8e8" : color, highlight ? .58 : 1);
      }
    } else if (id === "lace") {
      const pitch = interval(.81 + v*.16), sides = v === 1 || v === 4 ? [1,-1] : [1];
      ctx.beginPath(); line(ctx,frames); stroke(w*.1,color);
      for (const side of sides) {
        ctx.beginPath();
        for (let s=0; s<length; s+=pitch) {
          const stop=Math.min(length,s+pitch), span=(stop-s)/pitch;
          const a=at(frames,s),b=at(frames,stop),p=at(frames,mix(s,stop,.2)),q=at(frames,mix(s,stop,.8));
          const c=offset(p,side*radius(p)*(1.35+.1*v)*span),d=offset(q,side*radius(q)*(1.35+.1*v)*span);
          ctx.moveTo(a.x,a.y);ctx.bezierCurveTo(c.x,c.y,d.x,d.y,b.x,b.y);
          if(v>1){
            const c=offset(p,side*radius(p)*.45*span),d=offset(q,side*radius(q)*.45*span);
            ctx.moveTo(a.x,a.y);ctx.bezierCurveTo(c.x,c.y,d.x,d.y,b.x,b.y);
          }
        }
        stroke(w*.085,color);
      }
    } else {
      const traceCount = v === 0 ? 1 : v < 3 ? 2 : 3;
      // Rounded intermediate joints, pads at both terminals, optional vias outside the traces.
      for (let j=0;j<traceCount;j++) {
        const lane = j-(traceCount-1)/2;
        const track = frames.map(p => offset(p,lane*radius(p)*.65));
        ctx.beginPath(); line(ctx,track); stroke(w*.155,"#182126",.75);
        ctx.beginPath(); line(ctx,track); stroke(w*.095,color);
        ctx.beginPath(); line(ctx,track.map((p,i)=>offset({...frames[i],...p},-.022*w))); stroke(w*.025,"#fff8d5",.55);
        for (const p of [track[0],track[track.length-1]]) {
          const pad=w*.135;
          ctx.beginPath();ctx.arc(p.x,p.y,pad,0,TAU);fill(color);ctx.fill();
          ctx.beginPath();ctx.arc(p.x,p.y,pad*.46,0,TAU);fill("#182126",.88);ctx.fill();
        }
      }
      if(v>=2) {
        const gap=interval(2.05-v*.1);
        ctx.beginPath();
        for(let s=gap*.6,n=0;s<length-gap*.3;s+=gap,n++){
          const p=at(frames,s),q=offset(p,radius(p)*1.18*(n%2?1:-1));
          ctx.moveTo(q.x+w*.073,q.y);ctx.arc(q.x,q.y,w*.073,0,TAU);
          ctx.moveTo(q.x,q.y);const a=offset(p,radius(p)*.6*(n%2?1:-1));ctx.lineTo(a.x,a.y);
        }
        stroke(w*.05,color,.8);
      }
    }
  } finally {
    ctx.restore();
  }
}
