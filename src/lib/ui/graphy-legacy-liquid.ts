import type { FireRaster } from "./graphy-fire-renderer";
import { variantRaster, clamp, smooth, shapeNoise, shapeHash, type VariantSlot } from "./graphy-variant-kernel";

type LiquidKind = "water" | "waterDrops" | "waterSplash" | "waterWave" | "soapBubble" | "soapFoam" | "soapLetter" | "smoke";
type WaterStudy = {
  amplitude: number; frequency: number; crossWave: number; slope: number;
  thickness: number; roughness: number; refraction: number; tint: [number, number, number];
};

/** Six separate surface regimes: shallow stream, rounded meniscus, folded
 * sheet, capillary ripple, rolling wave and directional jet. These govern
 * both the moving contour and the optical height field. No sprite stamps. */
const WATER_STUDIES: readonly WaterStudy[] = [
  {amplitude:.027,frequency:8.5,crossWave:.11,slope:1.24,thickness:.070,roughness:.23,refraction:.34,tint:[73,166,201]},
  {amplitude:.020,frequency:4.4,crossWave:.19,slope:1.67,thickness:.095,roughness:.14,refraction:.20,tint:[120,195,212]},
  {amplitude:.046,frequency:5.7,crossWave:.29,slope:1.14,thickness:.052,roughness:.28,refraction:.38,tint:[37,145,186]},
  {amplitude:.034,frequency:15,crossWave:.32,slope:1.35,thickness:.037,roughness:.18,refraction:.45,tint:[88,190,211]},
  {amplitude:.086,frequency:5.1,crossWave:.48,slope:1.48,thickness:.086,roughness:.30,refraction:.42,tint:[28,127,168]},
  {amplitude:.051,frequency:7.0,crossWave:.22,slope:1.51,thickness:.058,roughness:.19,refraction:.30,tint:[76,174,200]},
];
type FilmStudy = { amplitude:number; frequency:number; thickness:number; spread:number; slope:number; glint:number; opacity:number };
/** Physically distinct thin-film regimes: fresh, draining, iridescent,
 * nearly depleted, thickened and a gently distorted film. */
const FILM_STUDIES: readonly FilmStudy[] = [
  {amplitude:.019,frequency:4.4,thickness:205,spread:56,slope:1.75,glint:.16,opacity:.47},
  {amplitude:.029,frequency:3.8,thickness:150,spread:96,slope:1.50,glint:.22,opacity:.35},
  {amplitude:.038,frequency:6.2,thickness:335,spread:135,slope:1.30,glint:.19,opacity:.49},
  {amplitude:.016,frequency:8.7,thickness:96,spread:35,slope:1.65,glint:.13,opacity:.27},
  {amplitude:.026,frequency:5.1,thickness:440,spread:145,slope:1.48,glint:.25,opacity:.56},
  {amplitude:.056,frequency:4.8,thickness:270,spread:123,slope:1.90,glint:.20,opacity:.43},
];
const SMOKE_STUDIES = [
  {bend:.038,scale:4.3,frequency:9,contrast:.50,density:.85,temperature:[146,164,184]},
  {bend:.075,scale:3.2,frequency:7,contrast:.72,density:1.00,temperature:[199,205,213]},
  {bend:.065,scale:5.8,frequency:15,contrast:.91,density:1.12,temperature:[126,129,137]},
  {bend:.042,scale:10,frequency:19,contrast:.78,density:.76,temperature:[193,182,166]},
  {bend:.107,scale:2.8,frequency:6,contrast:.57,density:.88,temperature:[156,173,188]},
  {bend:.056,scale:6.0,frequency:10,contrast:.88,density:1.10,temperature:[113,125,140]},
] as const;

const gauss=(n:number,width:number)=>Math.exp(-Math.pow(n/width,2));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const hashKind=(id:string)=>Array.from(id).reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619),2166136261)|0;
const luminance=(r:number,g:number,b:number)=>(r*.2126+g*.7152+b*.0722)/255;
const filmId=(id:string)=>id==="soapBubble"||id==="soapFoam"||id==="soapLetter";

function fbm(x:number,y:number,seed:number) {
  const n=shapeNoise(x+seed,y);
  return n*.57+shapeNoise(x*2.09+seed+7,y*2.03-8)*.29+shapeNoise(x*4.12+seed+11,y*4.18+5)*.14;
}

/** Coalesce the pre-existing sparse drops/films into an actual, connected
 * fluid density field. Unlike stamping droplet icons, the geometry is drawn
 * from the spatial neighbourhoods of the whole glyph, then a continuous
 * surface is shaded. Preserve gaps/counters of the glyph wherever possible. */
function coalesce(base:FireRaster,size:number,slot:VariantSlot,bubbles:boolean):FireRaster {
  const source=base.canvas, w=source.width,h=source.height;
  const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});if(!ctx)throw new Error("Canvas indisponível.");
  const sourceCtx=source.getContext("2d",{willReadFrequently:true});if(!sourceCtx)throw new Error("Canvas indisponível.");
  const original=sourceCtx.getImageData(0,0,w,h).data;
  // Gaussian density approximation of screen-space particle surface smoothing.
  // Small support avoids bridging separate letters and retains stroke holes.
  const support=size*(bubbles ? [.021,.028,.018,.024,.015,.032][slot-1] : [.035,.046,.028,.040,.031,.042][slot-1]);
  ctx.filter=`blur(${Math.max(.8,support)}px)`;ctx.drawImage(source,0,0);ctx.filter="none";
  const image=ctx.getImageData(0,0,w,h),pixels=image.data;
  for(let i=0;i<pixels.length;i+=4){
    const density=pixels[i+3]/255,src=original[i+3]/255;
    const a=smooth((density-(bubbles?.055:.079))/(bubbles?.19:.25));
    if(a<.001){pixels[i]=pixels[i+1]=pixels[i+2]=pixels[i+3]=0;continue;}
    // Keep the real optical hue information for local variation; eliminate
    // the individual opaque teardrop outlines and transparent holes.
    const blend=clamp(src*.18);
    pixels[i]=mix(pixels[i],original[i],blend);
    pixels[i+1]=mix(pixels[i+1],original[i+1],blend);
    pixels[i+2]=mix(pixels[i+2],original[i+2],blend);
    pixels[i+3]=Math.round(255*a);
  }
  ctx.putImageData(image,0,0);return {...base,canvas};
}

/** Finite-height water approximation. IOR about 1.333. Use Schlick Fresnel
 * plus a procedural studio reflection environment; an isolated PNG cannot
 * refract a background it has not been given. Every shade follows the
 * normal of the liquid geometry (including counters), not a fixed decal. */
function water(base:FireRaster,kind:LiquidKind,slot:VariantSlot,size:number,seed:number) {
  const s=WATER_STUDIES[slot-1],phase=seed*.21;
  const wave=kind==="waterWave",splash=kind==="waterSplash",drops=kind==="waterDrops";
  const amp=s.amplitude*(wave?1.25:splash?1.08:drops?.86:1);
  const f=s.frequency*(wave?.78:drops?1.12:1);
  return variantRaster(base,size,{
    warp(x,y,u,v){
      // Two travelling waves and a convergent curl field. Continuous inverse
      // mapping deforms every stroke rather than repeating a graphic.
      const bend=Math.sin(f*u+v*2.2+phase);
      const cross=Math.sin(f*.69*v-u*2.1+phase*.69);
      const flow=fbm(u*4.4+v*.6,v*3.7,seed)-.5;
      let dx=amp*(.46*cross+.43*flow+.18*Math.sin((v-u)*f*1.7+phase));
      let dy=amp*(.89*bend+.24*Math.sin(u*f*1.91-v*3.1+phase)+.29*flow);
      switch(slot){
        case 1: dx+=amp*.39*Math.sin(v*4+u*1.1); break; // laminar current
        case 2: dy+=amp*.38*Math.sin(v*7.2+u*4);dx*=1.26;break; // meniscus
        case 3: dx+=amp*.65*Math.sin(v*5+Math.sin(u*3)*1.7);break; // fluid sheet
        case 4: dx+=amp*.67*Math.sin(u*f*1.58-v*4);dy*=.69;break; // capillary ripple
        case 5: dx+=amp*.78*Math.sin(v*5.8+u*2.8);dy*=1.13;break; // rolling swell
        case 6: dx+=amp*.89*Math.sin(v*3.4+u*.85);dy+=amp*.25*Math.sin(v*8.5);break; // jet
      }
      return [x+size*dx,y+size*dy];
    },
    shade(p){
      const {u,v,d,a}=p;
      const rel=Math.max(.001,d/Math.max(1,size*s.thickness));
      // A convex meniscus has a steep rim and a calm center. Approximate
      // the slope from the signed contour gradient and wave derivatives.
      const edgeSlope=s.slope*Math.cos(Math.PI*.5*clamp(rel))+.14;
      const wavePhase=f*u+2.2*v+phase, crossPhase=.69*f*v-2.1*u+.69*phase;
      const bump=fbm(u*7,v*6,seed)-.5;
      let nx=p.nx*edgeSlope+s.crossWave*Math.cos(wavePhase)+.14*bump;
      let ny=p.ny*edgeSlope+s.crossWave*.73*Math.cos(crossPhase)+.09*bump;
      const norm=Math.hypot(nx,ny,1);nx/=norm;ny/=norm;const nz=1/norm;
      const fresnel=.0203+.9797*Math.pow(1-nz,5);
      // Reflected environmental light is a pair of finite softboxes on
      // the reconstructed surface; tight glints only occur on the normals
      // that face them, as opposed to a glossy outline applied everywhere.
      const rough=s.roughness*(splash?.90:1);
      const reflect=gauss(nx+.38,rough*.76)*gauss(ny+.47,rough*1.48);
      const strip=gauss(ny+.26+nx*.64,rough*.56)*smooth((-nx+.68)/1.16);
      const rim=gauss((rel-.12),.16)*clamp(.48-nx*.28-ny*.35);
      const trough=Math.sin(wavePhase*1.7+Math.sin(u*3.4-v*4.1)*1.8);
      const caustic=gauss(trough+.59,.25)*s.refraction*smooth(rel*1.45);
      const light=clamp(.09+reflect*.73+strip*.38+rim*.38+caustic*.45+fresnel*.82);
      const transmission=Math.exp(-.44*clamp(rel,0,2.2));
      const natural=clamp(.59+.28*ny+.15*nx+.22*bump);
      const inherited=luminance(p.r,p.g,p.b);
      const opacity=clamp((drops?.68:wave?.75:splash?.68:.66)+fresnel*.6+reflect*.19+rim*.19+clamp(rel)*.08,.40,.98);
      const blueShift=(drops?6:0)+(wave?9:0);
      const hue=s.tint;
      return [
        mix((hue[0]+blueShift)*(.35+.65*natural)*transmission+8*inherited,247,light),
        mix(hue[1]*(.48+.52*natural)*(.88+.12*transmission),252,light),
        mix(hue[2]*(.60+.40*natural),255,light),
        a*opacity,
      ];
    },
  });
}

/** Air/water/air thin-film interference: each wavelength sees the different
 * path length through the film. Vary film thickness with drainage and the
 * local normal rather than coloring an unchanged flat font with a rainbow. */
function soap(base:FireRaster,kind:LiquidKind,slot:VariantSlot,size:number,seed:number) {
  const f=FILM_STUDIES[slot-1],phase=seed*.19,foam=kind==="soapFoam",cluster=kind==="soapBubble";
  const amp=f.amplitude*(foam?.70:cluster?1.10:1);
  return variantRaster(base,size,{
    warp(x,y,u,v){
      const n=fbm(u*4+phase,v*4,seed)-.5;
      const a=f.frequency*u+v*3+phase,b=f.frequency*v-u*2;
      const curl=Math.sin(a+Math.sin(b)*.78);
      const dy=amp*(.74*Math.sin(b)+.64*n+.23*Math.sin(a*1.5));
      const dx=amp*(.65*curl+.54*n-.25*Math.sin(v*9+phase));
      return [x+size*dx,y+size*dy];
    },
    shade(p){
      const {u,v,d,a}=p,depth=d/Math.max(1,size*(foam?.043:.075));
      const optical=fbm(u*3.1+v*.6,v*4.1,seed);
      const drainage=clamp(.15+.70*v+.30*(optical-.5));
      const folds=Math.sin(u*f.frequency+v*2+1.8*Math.sin(v*3+phase));
      let nx=p.nx*(.16+f.slope*Math.cos(Math.PI*.5*clamp(depth)))+.14*folds;
      let ny=p.ny*(.16+f.slope*Math.cos(Math.PI*.5*clamp(depth)))+.18*Math.cos(v*f.frequency-u*2.5+phase);
      const norm=Math.hypot(nx,ny,1);nx/=norm;ny/=norm;
      const nz=1/norm,fr=.0203+.9797*Math.pow(1-nz,5);
      const thick=Math.max(20,f.thickness+(optical-.45)*f.spread+f.spread*.52*folds+drainage*f.spread*.63+(1-nz)*38);
      // Refraction angle inside the film follows Snell's law.
      const filmCos=Math.sqrt(1-(1-nz*nz)/(1.333*1.333));
      const interference=(lambda:number)=>.5-.5*Math.cos(4*Math.PI*1.333*thick*filmCos/lambda);
      const soft=gauss(nx+.38,f.glint*.9)*gauss(ny+.50,f.glint*1.6);
      const rim=gauss(depth-.09,.16)*clamp(.53-nx*.32-ny*.34);
      const ribbon=gauss(ny+.45+nx*.20,f.glint*.44)*smooth(-nx+.34);
      const glint=clamp(soft*.92+rim*.76+ribbon*.37+fr*.9);
      const cell=fbm(u*(foam?38:15),v*(foam?36:16),seed+29);
      const membrane=foam?smooth((cell-.24)*1.55):cluster?(.35+.65*cell):1;
      // Dense foam has multiple scattering in the tiny films. Its fields
      // remain coherent rather than laying down a repeated circle sprite.
      const scatter=foam?(.52+.36*membrane):cluster?.18+.19*membrane:.10;
      const reflected=[650,530,450].map(lambda=>mix(60+195*interference(lambda),235,scatter));
      const opacity=clamp(f.opacity*(foam?1.35:1)+(rim*.43+fr*.45+glint*.26)+(foam?.23*membrane:0),.13,.95);
      return [mix(reflected[0],255,glint),mix(reflected[1],255,glint),mix(reflected[2],255,glint),a*opacity];
    },
  });
}

/** Smoke: a warped density volume, never a rigid gray glyph. Back-lit
 * scattered light and extinction follow multiscale coherent turbulence.
 * The source alpha is kept so holes and transparent surroundings survive. */
function smoke(base:FireRaster,slot:VariantSlot,size:number,seed:number) {
  const s=SMOKE_STUDIES[slot-1],phase=seed*.15;
  return variantRaster(base,size,{
    warp(x,y,u,v){
      const head=clamp(1-v,0,1.35),shear=s.bend*(.4+.6*head);
      const n=fbm(u*s.scale+v*.9,v*s.scale*.85,seed)-.5;
      const swirl=Math.sin(u*s.frequency+v*3+phase+1.5*Math.sin(v*7));
      const drift=slot===5?.70*head*head:slot===2?.39*head:0;
      return [x+size*shear*(swirl*.70+n*.70+drift),
        y+size*s.bend*(.42*Math.cos(v*s.frequency-u*2+phase)+.65*n)];
    },
    shade(p){
      const {u,v,a,ny,nx}=p;
      const turbulent=fbm(u*s.scale+v*.7,v*s.scale,seed);
      const detail=fbm(u*s.frequency+2*turbulent,v*s.frequency+1.5*turbulent,seed+21);
      const tau=a/255*s.density*(.47+.53*detail);
      const optical=1-Math.exp(-tau*2.0);
      const shadow=clamp(.48+(.50-turbulent)*s.contrast+ny*.20+nx*.10);
      const scatter=clamp(.19+optical*.11+shadow*.48+detail*.23);
      const glint=slot===4?16:slot===2?14:5;
      return [
        mix(35,s.temperature[0],scatter)+glint*shadow,
        mix(41,s.temperature[1],scatter)+glint*shadow,
        mix(48,s.temperature[2],scatter)+glint*shadow,
        a*clamp(.53+.47*detail+.17*(s.density-1)),
      ];
    },
  });
}

export function renderLiquidVariant(base:FireRaster,id:string,slot:VariantSlot,size:number):FireRaster {
  const kind=id as LiquidKind;
  const seed=1+Math.floor(shapeHash(hashKind(id),slot)*97);
  if(kind==="smoke")return smoke(base,slot,size,seed);
  if(filmId(kind)){
    // Existing foam/cluster originals are left untouched; only the new
    // studies smooth the underlying fluid field before re-lighting.
    const source=kind==="soapLetter"?base:coalesce(base,size,slot,true);
    return soap(source,kind,slot,size,seed);
  }
  if(kind==="water"||kind==="waterDrops"||kind==="waterSplash"||kind==="waterWave"){
    // The caller supplies the continuous, non-stamped water shape for new
    // variants; the legacy waterDrops preset remains unchanged.
    return water(base,kind,slot,size,seed);
  }
  return base;
}
