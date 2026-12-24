import { GraphicAppearanceSchema, type GraphicAppearance, type GraphicFill, type GraphicFilter } from "./graphic-appearance";
import { requiresBakedAppearance } from "./graphic-appearance-preview";
import { clipGraphicMask } from "./graphic-mask-path";

function transparentCanvas(width: number, height = width): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  return canvas;
}
function ctx2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas2D indisponível.");
  return ctx;
}
function fillStyle(context: CanvasRenderingContext2D, fill: Exclude<GraphicFill, {kind:"solid"|"pattern"}>, width: number, height: number): CanvasGradient {
  let gradient: CanvasGradient;
  if (fill.kind === "linear") {
    const theta = (fill.angle - 90) * Math.PI / 180, rx = Math.cos(theta) * width / 2, ry = Math.sin(theta) * height / 2;
    gradient = context.createLinearGradient(width / 2 - rx, height / 2 - ry, width / 2 + rx, height / 2 + ry);
  } else if (fill.kind === "radial") {
    const x = fill.centerX * width, y = fill.centerY * height;
    gradient = context.createRadialGradient(x, y, 0, x, y, Math.hypot(width, height) * 0.6);
  } else {
    gradient = context.createConicGradient((fill.angle - 90) * Math.PI / 180, width / 2, height / 2);
  }
  for (const stop of fill.stops) {
    const r = parseInt(stop.color.slice(1,3),16),g = parseInt(stop.color.slice(3,5),16),b = parseInt(stop.color.slice(5,7),16);
    gradient.addColorStop(stop.at, `rgba(${r},${g},${b},${stop.opacity})`);
  }
  return gradient;
}
function drawPattern(ctx: CanvasRenderingContext2D, fill: Extract<GraphicFill, {kind:"pattern"}>, width: number, height: number): void {
  const spacing = Math.max(2, Math.round(fill.spacing));
  const tile = transparentCanvas(spacing * (fill.pattern === "checker" ? 2 : 1));
  const c = ctx2d(tile);
  c.fillStyle = fill.background; c.fillRect(0, 0, tile.width, tile.height);
  c.fillStyle = fill.color; c.strokeStyle = fill.color;
  if (fill.pattern === "dots") {
    c.beginPath(); c.arc(spacing/2,spacing/2,Math.max(0.5,spacing/9),0,Math.PI*2); c.fill();
  } else if (fill.pattern === "lines") {
    c.fillRect(0,0,Math.max(1,spacing/10),tile.height);
  } else if (fill.pattern === "grid") {
    c.fillRect(0,0,1,spacing); c.fillRect(0,0,spacing,1);
  } else if (fill.pattern === "checker") {
    c.fillRect(0,0,spacing,spacing); c.fillRect(spacing,spacing,spacing,spacing);
  } else {
    for (let y=0;y<spacing;y++) for (let x=0;x<spacing;x++) {
      const hash = ((x * 73856093) ^ (y * 19349663)) >>> 0;
      if (hash % 11 === 0) c.fillRect(x,y,1,1);
    }
  }
  const pattern = ctx.createPattern(tile, "repeat");
  if (pattern) { ctx.fillStyle = pattern; ctx.fillRect(0,0,width,height); }
}
function paintFill(ctx: CanvasRenderingContext2D, fill: GraphicFill, width: number, height: number): void {
  ctx.save();
  ctx.globalAlpha = fill.opacity;
  if (fill.kind === "solid") {
    ctx.fillStyle = fill.color; ctx.fillRect(0,0,width,height);
  } else if (fill.kind === "pattern") {
    drawPattern(ctx,fill,width,height);
  } else {
    ctx.fillStyle = fillStyle(ctx,fill,width,height); ctx.fillRect(0,0,width,height);
  }
  ctx.restore();
}
function applyFilter(input: HTMLCanvasElement, effect: GraphicFilter): HTMLCanvasElement {
  const width = input.width, height = input.height, output = transparentCanvas(width,height), ctx = ctx2d(output);
  if (effect.kind === "blur") {
    ctx.filter = `blur(${effect.radius}px)`;
    ctx.drawImage(input,0,0);
  } else if (effect.kind === "glow") {
    ctx.shadowColor = effect.color;
    ctx.shadowBlur = effect.radius * effect.strength;
    ctx.drawImage(input,0,0);
    ctx.shadowBlur = 0;
    ctx.drawImage(input,0,0);
  } else if (effect.kind === "bevel") {
    const offset = Math.max(0.5,effect.depth/3), radians = effect.angle * Math.PI/180;
    ctx.shadowColor = effect.shadow; ctx.shadowBlur = Math.max(1,effect.depth/2);
    ctx.shadowOffsetX = Math.cos(radians)*offset; ctx.shadowOffsetY = Math.sin(radians)*offset;
    ctx.drawImage(input,0,0);
    ctx.shadowColor = effect.highlight;
    ctx.shadowOffsetX = -Math.cos(radians)*offset; ctx.shadowOffsetY = -Math.sin(radians)*offset;
    ctx.drawImage(input,0,0);
  } else if (effect.kind === "glitch") {
    // Deterministic horizontal displacement with red/cyan channel separation.
    ctx.drawImage(input, 0, 0);
    const original = ctx.getImageData(0, 0, width, height);
    const output = ctx.createImageData(width, height);
    const bandHeight = Math.max(1, Math.ceil(height / effect.bands));
    for (let y = 0; y < height; y++) {
      const band = Math.floor(y / bandHeight);
      const hash = ((band + effect.seed + 1) * 2654435761) >>> 0;
      const shift = hash % 3 === 0 ? Math.round(((hash % 21) - 10) * effect.amount * width / 100) : 0;
      const fringe = Math.round(effect.amount * width / 100);
      for (let x = 0; x < width; x++) {
        const dest = (y * width + x) * 4;
        const sample = (dx: number) => (y * width + ((x - shift + dx) % width + width) % width) * 4;
        const center = sample(0), red = sample(fringe), blue = sample(-fringe);
        output.data[dest] = original.data[red];
        output.data[dest + 1] = original.data[center + 1];
        output.data[dest + 2] = original.data[blue + 2];
        output.data[dest + 3] = Math.max(original.data[center + 3], original.data[red + 3], original.data[blue + 3]);
      }
    }
    ctx.putImageData(output, 0, 0);
  } else {
    ctx.drawImage(input,0,0);
    const data=ctx.getImageData(0,0,width,height);
    const step = Math.max(1,Math.floor(effect.scale));
    for(let y=0;y<height;y+=step) for(let x=0;x<width;x+=step){
      const hash=((x*73856093)^(y*19349663))>>>0;
      const noise=((hash%256)-128)*effect.amount*0.25;
      for(let yy=y;yy<Math.min(height,y+step);yy++)for(let xx=x;xx<Math.min(width,x+step);xx++){
        const index=(yy*width+xx)*4;
        if(data.data[index+3] === 0)continue;
        for(let channel=0;channel<3;channel++) data.data[index+channel]=Math.max(0,Math.min(255,data.data[index+channel]+noise));
      }
    }
    ctx.putImageData(data,0,0);
  }
  return output;
}
/** Draws the effect-only pixels. Text, controls and hitboxes remain native Roblox UI. */
export async function appearancePng(
  input: GraphicAppearance, width = 512, baseColor?: string, height = width, alphaMaskDataUrl?: string, baseOpacity = 1
): Promise<Uint8Array> {
  const appearance = GraphicAppearanceSchema.parse(input);
  const w = Math.max(1, Math.min(2048, Math.round(width)));
  const h = Math.max(1, Math.min(2048, Math.round(height)));
  let canvas = transparentCanvas(w,h);
  const ctx = ctx2d(canvas);
  if (!appearance.fills.length && baseColor && /^#[0-9a-fA-F]{6}$/.test(baseColor)) {
    ctx.globalAlpha = Math.max(0,Math.min(1,baseOpacity));
    ctx.fillStyle = baseColor;
    ctx.fillRect(0,0,w,h);
    ctx.globalAlpha = 1;
  }
  for (const [index, fill] of [...appearance.fills].reverse().entries()) {
    ctx.globalCompositeOperation = index > 0 && appearance.blendMode !== "normal" ? appearance.blendMode : "source-over";
    paintFill(ctx, fill, w, h);
  }
  ctx.globalCompositeOperation = "source-over";
  for (const effect of appearance.filters) canvas = applyFilter(canvas,effect);
  if (appearance.mask === "shape") {
    // Clip the visual layer using the authored compound path (or native-equivalent rectangle).
    const masked = transparentCanvas(w,h), target = ctx2d(masked);
    target.beginPath();
    if (appearance.maskPath) clipGraphicMask(target, appearance.maskPath, w, h);
    else { target.rect(0,0,w,h); target.clip(); }
    target.drawImage(canvas,0,0); canvas=masked;
  }
  if (appearance.mask === "alpha") {
    if (!alphaMaskDataUrl?.startsWith("data:image/png;base64,")) {
      throw new Error("Máscara alfa exige uma imagem PNG transparente importada no elemento.");
    }
    const image = await new Promise<HTMLImageElement>((resolve,reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("Falha ao carregar a máscara PNG."));
      element.src = alphaMaskDataUrl;
    });
    const masked = transparentCanvas(w,h), target = ctx2d(masked);
    target.drawImage(canvas,0,0);
    target.globalCompositeOperation = "destination-in";
    target.drawImage(image,0,0,w,h);
    target.globalCompositeOperation = "source-over";
    canvas = masked;
  }
  if (appearance.opacity !== 1) {
    const dimmed = transparentCanvas(w,h), target = ctx2d(dimmed);
    target.globalAlpha = appearance.opacity; target.drawImage(canvas,0,0);
    canvas=dimmed;
  }
  const blob = await new Promise<Blob>((resolve,reject)=>canvas.toBlob(out=>
    out ? resolve(out) : reject(new Error("PNG não gerado.")), "image/png"));
  return new Uint8Array(await blob.arrayBuffer());
}
export function appearanceSignature(input: GraphicAppearance, baseColor?: string, width?: number, height?: number, baseOpacity = 1): string {
  return JSON.stringify({ appearance: GraphicAppearanceSchema.parse(input), baseColor: baseColor ?? null,
    width: width ?? null, height: height ?? null, baseOpacity });
}
export function hasGraphicTexture(appearance?: GraphicAppearance): boolean {
  return requiresBakedAppearance(appearance) && Boolean(appearance?.fills.length || appearance?.filters.length);
}
