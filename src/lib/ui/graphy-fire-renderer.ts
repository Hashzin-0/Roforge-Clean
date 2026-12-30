import type { FireVariant } from "./graphy-fire-presets";

/** Deterministic, transparent fire raster. Heat is emitted by glyph pixels, not a rectangle. */
export type FireRaster = {
  canvas: HTMLCanvasElement;
  baseline: number;
  left: number;
  fontAscent: number;
  fontDescent: number;
};

function hash(x: number, y: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
function noise(x: number, y: number): number {
  const ix = Math.floor(x), iy = Math.floor(y);
  let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

export function renderGraphyFire(text: string, font: string, size = 160, variant: FireVariant = "realistic"): FireRaster {
  const mask = document.createElement("canvas");
  const measure = mask.getContext("2d", { willReadFrequently: true });
  if (!measure) throw new Error("Canvas indisponível.");
  const value = text || "Texto";
  measure.font = font;
  const metrics = measure.measureText(value);
  const ascent = Math.ceil(metrics.actualBoundingBoxAscent || size * .8);
  const descent = Math.ceil(metrics.actualBoundingBoxDescent || size * .22);
  const left = Math.ceil(size * .22);
  const baseline = Math.ceil(size * .78) + ascent;
  const width = Math.min(2048, Math.max(32, Math.ceil(metrics.width) + left * 2));
  const height = Math.min(1024, baseline + descent + Math.ceil(size * .22));
  mask.width = width; mask.height = height;
  measure.font = font; measure.textBaseline = "alphabetic";
  measure.fillStyle = "#fff"; measure.fillText(value, left, baseline);
  const alpha = measure.getImageData(0, 0, width, height).data;
  if (variant === "illustrated") {
    // Graphic flames follow the upper edge of each glyph, with inked contours.
    const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext("2d");if(!ctx) throw new Error("Canvas indisponível.");
    ctx.font=font;ctx.textBaseline="alphabetic";ctx.lineJoin="round";
    const tongues: {x:number;y:number;w:number;h:number;lean:number}[]=[];
    for(let x=left+size*.06;x<width-left-size*.04;x+=size*.13) {
      const px=Math.floor(x);let y=0;
      while(y<baseline && alpha[(y*width+px)*4+3]<180)y++;
      if(y>=baseline)continue;
      tongues.push({x,y,w:size*(.055+hash(px,4)*.055),h:size*(.15+hash(px,9)*.46),
        lean:size*(hash(px,18)-.35)*.19});
    }
    const paint=(t:typeof tongues[number])=>{
      const {x,y,w,h,lean}=t;
      ctx.beginPath();ctx.moveTo(x-w,y+size*.075);
      ctx.bezierCurveTo(x-w*1.2,y-h*.25,x+lean*.35,y-h*.37,x+lean,y-h);
      ctx.bezierCurveTo(x+lean+w*.5,y-h*.56,x+w*.25,y-h*.42,x+w*.8,y+size*.075);
      ctx.closePath();
    };
    const ink=ctx.createLinearGradient(0,baseline-size*1.45,0,baseline);
    ink.addColorStop(0,"#fff348");ink.addColorStop(.44,"#ffae12");ink.addColorStop(.76,"#ff4610");ink.addColorStop(1,"#ae110a");
    ctx.strokeStyle="#731207";ctx.lineWidth=size*.046;ctx.fillStyle=ink;
    for(const t of tongues){paint(t);ctx.stroke();ctx.fill();}
    ctx.strokeText(value,left,baseline);ctx.fillText(value,left,baseline);
    ctx.strokeStyle="#ffe853";ctx.lineWidth=Math.max(1,size*.009);
    ctx.strokeText(value,left,baseline);
    return {canvas,baseline,left,fontAscent:metrics.fontBoundingBoxAscent||size*.8,
      fontDescent:metrics.fontBoundingBoxDescent||size*.2};
  }
  const heat = new Float32Array(width * height);
  const out = document.createElement("canvas");
  out.width = width; out.height = height;
  const ctx = out.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponível.");
  const pixels = ctx.createImageData(width, height);
  const data = pixels.data;
  // Advect heat upwards through a continuous turbulent field. The glyph is the only source.
  for (let y = height - 2; y >= 0; y--) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x, glyph = alpha[i * 4 + 3] / 255;
      const nx = x / size, ny = y / size;
      const turbulence = noise(nx * 8, ny * 4) * 2 - 1;
      const drift = clamp(x + turbulence * size * .0045 +
        (noise(nx * 19 + 7, ny * 9) - .5) * size * .003, 0, width - 2);
      const ix = Math.floor(drift), f = drift - ix, below = (y + 1) * width + ix;
      const rising = heat[below] * (1 - f) + heat[below + 1] * f;
      const rise = variant === "torch" ? .65 : variant === "embers" ? 3.1 :
        variant === "neon" ? 1.3 : 1;
      const cooling = rise * (.65 + 7.5 * Math.pow(noise(nx * 17, ny * 2.8 + 3), 2.4)) / size;
      const temperature = Math.max(glyph * (.89 + .11 * noise(nx * 22, ny * 17)), rising - cooling);
      heat[i] = temperature;
      if (temperature < .12) continue;
      const filament = noise(nx * 31 + turbulence * 1.8, ny * 12) * .65 +
        noise(nx * 63 + turbulence * 2, ny * 27) * .35;
      const t = clamp((temperature - .12 - (1 - glyph) * filament * .10) / .88, 0, 1);
      const k = i * 4;
      let red = 255, green = 255 * Math.pow(t, .88), blue = 215 * Math.pow(t, 5);
      if (variant === "blue") {
        red = 15 + 205 * Math.pow(t, 3); green = 75 + 180 * Math.pow(t, .8); blue = 255;
      } else if (variant === "neon") {
        red = 255; green = 35 + 205 * Math.pow(t, 2); blue = 12 + 155 * Math.pow(t, 5);
      } else if (variant === "embers" || variant === "lava" || variant === "volcano") {
        const crack = variant === "lava" ? Math.abs(noise(nx * 15 + turbulence, ny * 15) - .5) : 1;
        const hot = variant === "volcano"
          ? (Math.abs(noise(nx * 22 + turbulence, ny * 19) - .5) < .06 ? .96 : t * .55)
          : variant === "lava" && crack < .045 ? 1 : t;
        red = 70 + 185 * hot; green = 9 + 200 * Math.pow(hot, 2.7); blue = 40 * Math.pow(hot, 6);
      } else if (variant === "torch") {
        green = 255 * Math.pow(t, .68); blue = 205 * Math.pow(t, 4);
      }
      data[k] = Math.round(red); data[k + 1] = Math.round(green); data[k + 2] = Math.round(blue);
      data[k + 3] = Math.round(255 * Math.min(1, t * 3.2));
    }
  }
  const flame = document.createElement("canvas");
  flame.width = width; flame.height = height;
  const fc = flame.getContext("2d");
  if (!fc) throw new Error("Canvas indisponível.");
  fc.putImageData(pixels, 0, 0);
  if (variant === "neon") {
    const outline = document.createElement("canvas");
    outline.width = width; outline.height = height;
    const oc = outline.getContext("2d");
    if (oc) {
      oc.drawImage(flame, 0, 0); oc.globalCompositeOperation = "source-in";
      oc.fillStyle = "#ff6012";
      oc.fillRect(0, 0, width, height);
      const radius = size * .012;
      ctx.save();
      if (variant === "neon") { ctx.shadowColor = "#ff3a08"; ctx.shadowBlur = size * .08; }
      for (let n = 0; n < 8; n++) {
        const angle = n * Math.PI / 4;
        ctx.drawImage(outline, Math.cos(angle) * radius, Math.sin(angle) * radius);
      }
      ctx.restore();
    }
  }
  ctx.save();
  ctx.globalAlpha = .65; ctx.filter = `blur(${Math.max(2, size * .035)}px)`;
  ctx.drawImage(flame, 0, 0); ctx.restore();
  ctx.drawImage(flame, 0, 0);
  // Sparse embers originate above heated pixels, never in the text's bounding box as a fill.
  for (let x = left; x < width - left; x += Math.max(3, size * .055)) {
    const px = Math.floor(x);
    let y = 1;
    while (y < baseline + descent && heat[y * width + px] < .42) y++;
    if (y >= baseline + descent) continue;
    const r = hash(px, 11);
    if (r < .45) continue;
    const py = y - size * (.04 + hash(px, 29) * .22);
    if (py < 1) continue;
    ctx.save(); ctx.translate(px, py); ctx.rotate((r - .5) * .7);
    ctx.fillStyle = variant === "blue" ? "#7beaff" : r > .75 ? "#ffe592" : "#ff8625";
    ctx.shadowColor = variant === "blue" ? "#249cff" : "#ff5b10"; ctx.shadowBlur = size * .025;
    ctx.beginPath(); ctx.ellipse(0, 0, Math.max(.6, size * .006), Math.max(1, size * .018), 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  return { canvas: out, baseline, left, fontAscent: metrics.fontBoundingBoxAscent || size * .8,
    fontDescent: metrics.fontBoundingBoxDescent || size * .2 };
}
