import type { FireRaster } from "./graphy-fire-renderer";
import { opticalEnergy, opticalGeometry } from "./graphy-optics-geometry";
import { graphyParam, type GraphyVariantOptions } from "./graphy-variant-options";
import { clamp, shapeHash, shapeNoise, smooth, variantRaster, type VariantPixel, type VariantSlot } from "./graphy-variant-kernel";

type RGB = [number, number, number];
type RGBA = [number, number, number, number];
type OpticalSurface = "holographic" | "prism" | "neon" | "candy" | "galaxy" | "stellar" | "electric";

const mix = (a: RGB, b: RGB, t: number): RGB => {
  const k = clamp(t);
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
};
const lift = (a: RGB, intensity: number): RGB => [a[0] * intensity, a[1] * intensity, a[2] * intensity];
const gaussian = (x: number, w: number) => Math.exp(-((x / w) ** 2));
const frac = (v: number) => v - Math.floor(v);
const triangle = (v: number) => Math.abs(frac(v) - .5) * 2;
const rgba = (c: RGB, alpha: number): RGBA => [...c, alpha];

/** A compact distance-derived relief; the finite differences are calculated by
 * the shared raster kernel before this function evaluates lighting. */
function normal(p: VariantPixel, size: number, bendX = 0, bendY = 0) {
  const edge = 1 - smooth(p.d / (size * .09));
  const x = p.nx * edge + bendX, y = p.ny * edge + bendY;
  const inv = 1 / Math.hypot(x, y, 1);
  return [x * inv, y * inv, inv] as const;
}

/** Thin-film interference proxy. At different optical thicknesses/angles, the
 * RGB bands constructively interfere at different phase offsets. The 3-sample
 * visible-light calculation is an artistic approximation, not spectral PBR. */
function thinFilm(phase: number): RGB {
  return [210 + 45 * Math.cos(phase * 2.04), 178 + 68 * Math.cos(phase * 2.45 + 1.5),
    215 + 40 * Math.cos(phase * 2.91 + 2.4)];
}
const white: RGB = [255, 255, 255];

function hologram(p: VariantPixel, slot: VariantSlot, size: number): RGBA {
  const { u, v } = p;
  let phase: number, bendX: number, bendY: number, facets = 0, rough = .10;
  // Each preset has its own microgeometry: creases, directional grating,
  // undulating membrane, cell boundaries, lenticular sheets or taut film.
  switch (slot) {
    case 1: {
      const fold = shapeNoise(u * 8 + v * 2, v * 9 - u * 3);
      const crease = triangle(u * 3.2 + v * 1.7 + fold);
      phase = 8 + fold * 8 + crease * 3; bendX = (crease - .5) * .75; bendY = (fold - .5) * .72;
      facets = gaussian(crease - .15, .09) * .45; rough = .24; break;
    }
    case 2: {
      const grating = Math.sin((u * 1.6 - v) * 45);
      phase = 7 + v * 6 + grating * .55; bendX = grating * .13; bendY = Math.cos((u * 1.6 - v) * 45) * .15;
      facets = gaussian(grating - .94, .13) * .32; rough = .05; break;
    }
    case 3: {
      const a = Math.sin(u * 5.2 + v * 7.1), b = Math.cos(u * 6.2 - v * 3.6);
      phase = 8.6 + a * 4 + b * 2; bendX = b * .3; bendY = a * .45; break;
    }
    case 4: {
      const a = shapeNoise(u * 15, v * 19), b = shapeNoise(u * 6 + a, v * 7);
      phase = 9 + a * 3 + b * 7; bendX = (a - .5) * .35; bendY = (b - .5) * .50;
      facets = gaussian(a - .68, .12) * .33; rough = .31; break;
    }
    case 5: {
      const ridge = Math.sin(u * 22 + Math.sin(v * 7) * 3);
      phase = 6 + ridge * 3 + v * 2; bendX = ridge * .62; bendY = Math.cos(v * 7) * .11;
      facets = gaussian(ridge - .86, .24) * .5; break;
    }
    default: {
      const a = Math.sin(u * 3 + v * 3), b = Math.cos(v * 5 - u * 2);
      phase = 12 + a * 1.3 + b * 4; bendX = a * .14; bendY = b * .22;
      rough = .025;
    }
  }
  const [nx, ny, nz] = normal(p, size, bendX, bendY);
  const film = thinFilm(phase * (.63 + .37 * nz) + nx * 1.3 - ny * 1.8);
  const reflection = gaussian(ny + nx * .45 + .28, .10 + rough * .48);
  const grazing = (1 - nz) ** 2;
  const c = mix(lift(film, .68 + nz * .28 - rough * .16), white, clamp(reflection * .42 + facets + grazing * .4));
  return rgba(c, p.a);
}

/** A faceted dispersive dielectric. Directional spectral lobes depend on the
 * face normals, rather than painting a rainbow shared with iridescent film. */
function prism(p: VariantPixel, slot: VariantSlot, size: number): RGBA {
  const { u, v } = p;
  const j = shapeNoise(u * 2.8 + slot * 16, v * 3.1);
  let f = 0, side = 0, seam = 0, bendX = 0, bendY = 0, split = 1;
  switch (slot) {
    case 1: {
      const a = frac((u + v * .6 + j * .13) * 4.1), b = frac((v - u * .5) * 5.2);
      f = a + b < 1 ? 1 : -1; side = triangle(a - b);
      seam = Math.min(a, b, 1 - a, 1 - b, Math.abs(a + b - 1));
      bendX = f * .52; bendY = (side - .5) * .4; break;
    }
    case 2: {
      const a = frac((u + j * .09) * 6), b = frac(v * 5);
      f = (Math.abs(a - .5) > Math.abs(b - .5) ? a : b) - .5;
      side = Math.max(Math.abs(a - .5), Math.abs(b - .5)) * 2;
      seam = Math.min(1 - side, Math.abs(Math.abs(a - .5) - Math.abs(b - .5)));
      bendX = Math.sign(a - .5) * side * .7; bendY = Math.sign(b - .5) * side * .52;
      break;
    }
    case 3: {
      const a = frac((u - v * 1.7 + j * .2) * 5.5);
      f = Math.floor((u - v * 1.7) * 5.5) % 2; side = triangle(a);
      seam = Math.min(a, 1 - a); bendX = (a - .5) * 1.25; bendY = -(a - .5) * .75;
      split = 1.5; break;
    }
    case 4: {
      const a = Math.sin((u + j * .12) * 16 + Math.sin(v * 8) * 2);
      f = a; side = Math.abs(a); seam = Math.abs(a); bendX = a * .75; bendY = Math.sin(v * 14) * .25; break;
    }
    case 5: {
      const a = frac(u * 13 + v * 2.7 + j * .1);
      f = a; side = triangle(a); seam = Math.min(a, 1 - a);
      bendX = (a - .5) * 1.3; bendY = (j - .5) * .24; split = 1.7; break;
    }
    default: {
      const a = frac((u + v) * 2 + j * .35), b = frac((v - u) * 3);
      f = a - b; side = Math.max(a, b); seam = Math.min(a, b, 1 - a, 1 - b);
      bendX = Math.sign(f) * .7; bendY = (side - .5) * 1.3; split = 2;
    }
  }
  const [nx, ny, nz] = normal(p, size, bendX, bendY);
  const ray = .5 + nx * .63 - ny * .42 + f * .1;
  const sky = .24 + .34 * clamp(nz + .18 * side);
  const bands: RGB = [
    112 + 142 * gaussian(ray - .24 - split * .03, .13),
    142 + 113 * gaussian(ray - .53, .13),
    171 + 84 * gaussian(ray - .78 + split * .03, .16)
  ];
  // Red, green and blue are displaced by unequal directions through this
  // stylized face field, a low-cost proxy for wavelength-varying refraction.
  const spectralEdge = Math.max(gaussian(ray - .20, .10), gaussian(ray - .78, .10));
  const caustic = gaussian(seam, .04) * .54 + gaussian(ray - .44, .045) * .22;
  const c = mix(lift(bands, sky + spectralEdge * .42 + .22), white, caustic);
  return rgba(c, p.a);
}

/** Hard sugar, pulled candy and caramel are dielectric solids; glassy
 * highlights are distinct from depth-dependent pigment absorption. */
function candy(p: VariantPixel, slot: VariantSlot, size: number): RGBA {
  const {u,v} = p, d = p.d / size;
  const low = shapeNoise(u * 3.2 + slot * 16, v * 3.8);
  let pigment: RGB, folds = 0, bx = 0, by = 0, rough = .12, opaque = .28;
  switch (slot) {
    case 1: {
      const band = Math.sin((u * 1.6 + v) * 19 + low * 3);
      pigment = mix([255, 112, 166], [255, 240, 226], smooth((band + .25) * 1.2));
      folds = triangle((u * 1.6 + v) * 3); bx = band * .35; by = -band * .25; opaque = .6;
      break;
    }
    case 2: {
      const grain = shapeNoise(u * 53, v * 48);
      pigment = [231, 101 + grain * 30, 147 + grain * 23];
      folds = smooth((grain - .62) / .38); bx = (grain - .5) * .38; by = (low - .5) * .2; rough = .33;
      opaque = .72; break;
    }
    case 3:
      pigment = [243, 66, 127]; bx = Math.sin(u * 6 + v * 3) * .16; by = Math.sin(v * 5) * .20;
      rough = .035; opaque = .04; folds = gaussian(low - .57, .05) * .24; break;
    case 4: {
      const stripe = Math.sin(u * 12 + v * 19 + Math.sin(v * 7) * 4);
      pigment = mix([195, 15, 82], [255, 241, 214], smooth((stripe + .35) * 1.9));
      folds = .25 * triangle((u * 12 + v * 19) / 6.28); bx = stripe * .17; by = stripe * .24; opaque = .67;
      break;
    }
    case 5: {
      const fold = Math.sin(u * 10 + low * 3 + Math.sin(v * 6) * 3);
      pigment = mix([218, 73, 148], [255, 181, 197], .5 + .5 * fold);
      folds = gaussian(fold - .6, .25) * .2; bx = fold * .45; by = Math.sin(v * 8) * .18; rough = .22;
      opaque = .81; break;
    }
    default:
      pigment = mix([204, 74, 45], [253, 182, 74], low);
      bx = Math.sin(u * 4 + v * 5) * .22; by = Math.cos(v * 8 + u * 3) * .32;
      rough = .065; opaque = .04; folds = gaussian(low - .72, .08) * .17;
  }
  const [nx,ny,nz] = normal(p,size,bx,by);
  const thickness = 1 - Math.exp(-Math.max(.005,d + .012) * 10);
  const absorption: RGB = [255 - (255 - pigment[0]) * thickness, 255 - (255 - pigment[1]) * thickness, 255 - (255 - pigment[2]) * thickness];
  const light = .66 + clamp(.32 - nx * .14 - ny * .26);
  const specular = gaussian(nx * .38 + ny + .3, .06 + rough * .48);
  const c = mix(lift(mix(absorption,pigment,opaque),light),white,clamp(specular*(.42 - rough * .5) + folds*.35 + (1-nz)*.12));
  return rgba(c, p.a * (.88 + opaque * .1 + thickness * .08));
}

/** Jittered stars occupy a sparse cell field. Radius and luminosity are
 * deterministic and vary continuously, instead of repeating an icon stamp. */
function star(u: number, v: number, cells: number, seed: number, density: number) {
  const x = u * cells, y = v * cells, cx = Math.floor(x), cy = Math.floor(y);
  const rr = shapeHash(cx + seed * 13, cy - 71);
  if (rr < 1 - density) return 0;
  const sx = .22 + .56 * shapeHash(cx - 29, cy + seed * 17);
  const sy = .22 + .56 * shapeHash(cx + 43, cy - seed * 7);
  const radius = .075 + .15 * rr ** 4;
  const dx = frac(x) - sx, dy = frac(y) - sy;
  const d2 = dx * dx + dy * dy;
  const point = Math.exp(-d2 / (radius * radius));
  const streak = rr > .975 ? (gaussian(dx, .04) * gaussian(dy, .24) + gaussian(dx, .24) * gaussian(dy, .04)) * .20 : 0;
  return clamp(point + streak);
}

/** Coherent dust and emissive gas fields, rather than independent random
 * colors. A separate sparse star field remains fixed to the glyph material. */
function galaxy(p: VariantPixel, slot: VariantSlot, size: number): RGBA {
  const {u,v} = p;
  const n = shapeNoise(u * 2.7 + slot * 11.1, v * 3.1);
  const q = shapeNoise(u * 10.3 + n * 3,v * 10.7 - n * 2);
  const fine = shapeNoise(u * 24.7 + q,v * 23.1);
  let gas: number, dust: number, hue: number, stars: number;
  switch (slot) {
    case 1: {
      const cx = frac(u * .72) - .5, cy = (v - .43) * .8;
      const a = Math.atan2(cy,cx), r = Math.hypot(cx,cy);
      const arm = (1 + Math.cos(a * 2 + r * 17 + n * .7)) * .5;
      gas = clamp(arm * .7 + n * .38); dust = .42 * gaussian(arm - .45, .14); hue = .65 * q;
      stars = .12; break;
    }
    case 2: {
      const a = Math.sin(u * 7 + v * 10 + n * 3);
      const bar = gaussian(v - .45 + Math.sin(u * 2) * .19, .14);
      gas = clamp(bar * .85 + .32 * a + n * .35); dust = .38 * (1 - bar); hue = .23 + q * .38; stars = .10; break;
    }
    case 3: {
      const lane = gaussian(v - .41 - Math.sin(u * 3.7 + n) * .23, .09 + q * .04);
      gas = clamp(n * .64 + q * .34); dust = lane * .88; hue = .36 + fine * .2; stars = .11; break;
    }
    case 4:
      gas = smooth((n * .66 + q * .34 - .23) / .59); dust = (1-gas) * .40; hue = q * .8; stars = .075; break;
    case 5:
      gas = gaussian(v - .38 + Math.sin(u * 2.1) * .09,.30) * (.61 + n * .39);
      dust = .14 * q; hue = .23 + n * .19; stars = .09; break;
    default: {
      const cloud = shapeNoise(u * 8 + q,v * 6);
      gas = smooth((cloud + .34 * fine - .32)/.75); dust = (1-cloud)*.38; hue = q * .78; stars = .19;
    }
  }
  const nebula = mix([56, 116, 224], [219, 68, 182], hue);
  const gasColor = mix([15, 12, 47], nebula,clamp(.12 + gas * 1.04 - dust * .72 + fine * .18));
  const light = star(u,v,32,slot,stars * 1.4);
  const edge = 1-smooth(p.d/(size*.06));
  return rgba(mix(gasColor,[242,248,255],clamp(light*.97 + edge*.18*gas)),p.a * (.86 + .14 * clamp(gas + light)));
}

/** Photospheric granular cells, broad convection and magnetic-style loops.
 * These are procedural emissive textures; they don't simulate a real star. */
function stellar(p: VariantPixel, slot: VariantSlot, size: number): RGBA {
  const {u,v} = p;
  const n = shapeNoise(u*4+slot*25,v*4.9), q = shapeNoise(u*14+n*2,v*13-n*2);
  const granule = shapeNoise(u*45+q*2,v*42+q);
  let cold: RGB, hot: RGB, intensity: number, filament: number;
  switch (slot) {
    case 1:
      cold=[49,16,35];hot=[250,174,91]; intensity=.34+.48*smooth(granule)+q*.15;filament=gaussian(granule-.29,.10)*.18;break;
    case 2:
      cold=[37,11,21];hot=[255,106,57]; intensity=.16+n*.55+q*.27;filament=gaussian(q-.58,.10)*.28;break;
    case 3:
      cold=[8,21,76];hot=[125,212,255]; intensity=.15+q*.54+n*.31;filament=gaussian(granule-.58,.07)*.30;break;
    case 4: {
      const arch = Math.sin(u*17+Math.sin(v*8)*4+n*2);
      cold=[48,10,56];hot=[255,140,198]; intensity=.19+q*.46+n*.20;filament=gaussian(arch-.84,.21)*.52;break;
    }
    case 5: {
      const field = Math.sin(u*13-v*21+q*7);
      cold=[21,17,86];hot=[190,162,250]; intensity=.20+n*.43+q*.24;filament=gaussian(field-.88,.18)*.60;break;
    }
    default:
      cold=[31,12,63];hot=[255,227,159]; intensity=.19+n*.22+smooth(q)*.43+granule*.13;
      filament=gaussian(granule-.67,.09)*.45;
  }
  const corona = (1-smooth(p.d/(size*.042)))*(.25+n*.32);
  const c = mix(mix(cold,hot,clamp(intensity)),[255,251,230],clamp(filament*.6+corona));
  return rgba(c,p.a*(.84+.16*clamp(intensity+filament+corona)));
}

function isOpticalSurface(id:string):id is OpticalSurface {
  return id==="holographic"||id==="prism"||id==="neon"||id==="candy"||id==="galaxy"||id==="stellar"||id==="electric";
}

/** Optical parameter mapping: reflection controls specular contribution,
 * glow drives emissive luminance, iridescence adds angle-dependent phase,
 * detail drives local microstructure and saturation changes chroma. */
function opticalGrade(c:RGBA,p:VariantPixel,size:number,options:GraphyVariantOptions|undefined):RGBA{
  if(!options)return c;
  const spec=graphyParam(options,"reflection")-.5, emit=graphyParam(options,"glow")-.5;
  const iris=graphyParam(options,"iridescence")-.5, sat=graphyParam(options,"saturation")-.5, detail=graphyParam(options,"detail")-.5;
  const lum=(c[0]*.2126+c[1]*.7152+c[2]*.0722);
  const grazing=1-smooth(p.d/(size*.07));
  const highlight=Math.exp(-(((p.ny+p.nx*.4+.30)/.22)**2));
  const phase=p.u*4+p.v*5+p.nx*3;
  const texture=(shapeNoise(p.u*31,p.v*29)-.5)*detail*28;
  const channels:RGB=[c[0],c[1],c[2]].map((value,k)=>{
    const chroma=lum+(value-lum)*(1+sat*1.65);
    return clamp(chroma+spec*highlight*65+emit*(.22+.78*lum/255)*55+iris*Math.cos(phase+k*2.094)*grazing*72+texture,0,255);
  }) as RGB;
  return rgba(channels,c[3]);
}

function gradeEnergy(raster:FireRaster,size:number,options?:GraphyVariantOptions):FireRaster{
  if(!options)return raster;
  // Energy geometry already has its physical halo/glass layers. Grade only
  // the occupied alpha, not the transparent background.
  return variantRaster(raster,size,{normalRadius:.012,shade:p=>opticalGrade([p.r,p.g,p.b,p.a],p,size,options)});
}

export function renderOpticsVariant(base: FireRaster, id: string, slot: VariantSlot, size: number, text: string, font: string, options?:GraphyVariantOptions): FireRaster {
  if(!isOpticalSurface(id)) return base;
  if(id==="neon"||id==="electric")return gradeEnergy(opticalEnergy(base,id,slot,size,text,font,options),size,options);
  const geometry=opticalGeometry(base,id,slot,size,text,font,options);
  const shade = (p:VariantPixel):RGBA => {
    let c:RGBA;
    switch(id){
      case "holographic": c=hologram(p,slot,size);break;
      case "prism": c=prism(p,slot,size);break;
      case "candy": c=candy(p,slot,size);break;
      case "galaxy": c=galaxy(p,slot,size);break;
      case "stellar": c=stellar(p,slot,size);break;
    }
    return opticalGrade(c,p,size,options);
  };
  return variantRaster(geometry,size,{normalRadius:.012,shade});
}
