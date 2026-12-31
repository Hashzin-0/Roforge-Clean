import type { FireRaster } from "./graphy-fire-renderer";
import { mineralGeometry, compositeMineral } from "./graphy-mineral-geometry";
import { graphyParam, type GraphyVariantOptions } from "./graphy-variant-options";
import { clamp, smooth, shapeNoise, shapeHash, variantRaster, type VariantPixel, type VariantSlot } from "./graphy-variant-kernel";

type Vec = [number, number, number];
type RGBA = [number, number, number, number];
type Controls=ReturnType<typeof mineralControls>;
function mineralControls(options?:GraphyVariantOptions){
  return {roughness:graphyParam(options,"roughness"), relief:graphyParam(options,"relief"),
    reflection:graphyParam(options,"reflection"),grain:graphyParam(options,"grain"),
    fracture:graphyParam(options,"fracture"), detail:graphyParam(options,"detail"),
    transmission:graphyParam(options,"transmission"),clarity:graphyParam(options,"clarity")};
}
const TAU = Math.PI * 2;

const dot = (a:Vec,b:Vec) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function normal(x:number,y:number,z=1):Vec {
  const n=Math.hypot(x,y,z)||1;
  return [x/n,y/n,z/n];
}
function srgb(x:number) {
  const c=clamp(x);
  return 255*(c<=.0031308?12.92*c:1.055*Math.pow(c,1/2.4)-.055);
}
function output(c:Vec,p:VariantPixel,opacity=1):RGBA {
  // Soft shoulder preserves colored metal highlights; encode sRGB only
  // after evaluating the optically motivated model in linear RGB.
  const expose=(v:number)=>srgb(v/(1+.38*Math.max(0,v)));
  return [expose(c[0]),expose(c[1]),expose(c[2]),p.a*opacity];
}

/* A shared studio environment is sampled along the reflection vector, not
 * drawn as stripes in screen coordinates. Rough surfaces broaden its lobes.
 * These analytic area-light approximations need no image or WebGL context. */
const KEY=normal(-.73,-.52,.48), FILL=normal(.79,-.39,.48);
const RIM=normal(.14,.96,.28);
function environment(r:Vec,rough:number) {
  const width=.012+rough*rough*.24;
  const soft=(dir:Vec,scale:number)=>
    Math.exp(-(1-clamp(dot(r,dir),0,1))/(width*scale));
  const horizon=.11+.21*smooth(.5-r[1]*.75)+.19*smooth(.38-r[2]*.65);
  return horizon+.85*soft(KEY,1.9)+.49*soft(FILL,.75)+.68*soft(RIM,1.4);
}
/** Rectangular studio luminaires and dark flags in angular space. These
 * reflect in the curved metal, so their shape follows the stroke's normals.
 * Roughness broadens the lights instead of flattening the metal to paint. */
function metalStudio(r:Vec,rough:number) {
  const az=Math.atan2(r[0],r[2]),el=Math.asin(clamp(r[1],-1,1));
  const box=(cx:number,cy:number,hw:number,hh:number,power:number)=>{
    const delta=Math.abs(Math.atan2(Math.sin(az-cx),Math.cos(az-cx)));
    const blur=.15+rough*.55;
    return power*smooth((hw+blur-delta)/(2*blur))*smooth((hh+blur-Math.abs(el-cy))/(2*blur));
  };
  const room=.17+.10*smooth(.5-el*.7)+.09*smooth(.5+el*.8);
  return room+box(-.43,-.39,.70,.23,3.8)+box(.90,.04,.20,.86,2.5)+
    box(-1.20,.27,.18,.53,1.4)+box(.08,.93,.84,.13,2.1)+
    box(-.18,-1.0,.59,.12,.55);
}
function reflected(n:Vec):Vec {
  return [2*n[2]*n[0],2*n[2]*n[1],2*n[2]*n[2]-1];
}
function contourNormal(p:VariantPixel,size:number,bevel:number,bulge:number):Vec {
  const edge=1-smooth(p.d/Math.max(1,size*bevel));
  // Distance gradient describes the outward direction at holes and every
  // exterior contour. The smooth crown bends highlights across the face.
  return normal(p.nx*edge*2.7 + .10*Math.sin(p.u*4),
    p.ny*edge*2.7+(p.v-.5)*bulge);
}
function facets(u:number,v:number,frequency:number,seed:number):[number,number] {
  // Piecewise planar, continuous triangulation: adjacent triangles share
  // their vertex heights. A discrete face normal comes from that triangle,
  // never from a random per-pixel palette.
  const a=(u*.866-v*.5)*frequency, b=(u*.5+v*.866)*frequency;
  const i=Math.floor(a),j=Math.floor(b),s=a-i,t=b-j;
  const h=(x:number,y:number)=>shapeHash(x+seed,y-seed)-.5;
  const a0=h(i,j),b0=h(i+1,j),c0=h(i,j+1),d0=h(i+1,j+1);
  const dx=s+t<1?b0-a0:d0-c0, dy=s+t<1?c0-a0:d0-b0;
  return [dx*.866+dy*.5,-dx*.5+dy*.866];
}
function noiseSlope(u:number,v:number,frequency:number):[number,number] {
  const x=u*frequency,y=v*frequency;
  return [(shapeNoise(x+.24,y)-shapeNoise(x-.24,y))*2,
    (shapeNoise(x,y+.24)-shapeNoise(x,y-.24))*2];
}

/* Metallic F0 colors approximate optical reflectance in linear light.
 * Gold, silver and copper are conductors (not yellow/gray diffuse paint).
 * Bronze is an alloy, so its parameters describe this artistic finish. */
const metals:Record<string,Vec>={
  gold:[1,.72,.30],silver:[.972,.95,.90],chrome:[.76,.80,.85],
  copper:[.97,.55,.36],bronze:[.84,.58,.30],
};
const metalRoughness:Record<string,number>={gold:.18,silver:.15,chrome:.075,copper:.22,bronze:.28};
function metalShade(p:VariantPixel,id:string,slot:VariantSlot,size:number,k:Controls):RGBA {
  const n0=slot===1?contourNormal(p,size,.17,1.14):
    slot===2?contourNormal(p,size,.032,.38):
    slot===6?contourNormal(p,size,.082,.48):contourNormal(p,size,.095,.72);
  let dx=n0[0],dy=n0[1],rough=metalRoughness[id]??.2,detail=1;
  if(slot===2) {
    // Tiny longitudinal tool marks make the specular response anisotropic.
    const hair=shapeNoise(p.u*4,p.v*(90+k.grain*160))-.5;
    const cross=shapeNoise(p.u*9,p.v*80)-.5;
    dy+=hair*.36+.72*Math.cos(p.v*17);dx+=cross*.045;rough+=.20;
    detail=1+hair*.20;
  } else if(slot===3) {
    // Hammered depressions on a metal sheet reflect individually. Continuous
    // height noise and its local derivative make real dent normals.
    const slope=noiseSlope(p.u,p.v,7+k.detail*10);
    dx+=slope[0]*2.4;dy+=slope[1]*2.4;rough+=.14;
    detail=.80+shapeNoise(p.u*12,p.v*12)*.36;
  } else if(slot===4) {
    // The engraving is a recessed line cut into the surface, not a second
    // outline floating above the text. Curves turn around the bevel.
    const z=p.u*20+p.v*7+Math.sin(p.v*13)*.78;
    const stripe=(1+Math.cos(z*TAU))*.5;
    const groove=Math.pow(stripe,11)*smooth(p.d/(size*.026+1));
    const edge=Math.sin(z*TAU)*Math.pow(stripe,9);
    dx+=edge*.56;dy+=edge*.31;rough+=.11+groove*.14;
    detail=1-groove*.54;
  } else if(slot===5) {
    // Irregular cast alloy: broad waves, small surface pits and a rough
    // reflection; wear responds to the actual height of those depressions.
    const slope=noiseSlope(p.u,p.v,6);
    const grains=shapeNoise(p.u*46,p.v*46);
    dx+=slope[0]*1.1+(grains-.5)*.2;dy+=slope[1]*1.1;rough+=.32;
    detail=.70+.36*smooth(grains);
  } else if(slot===6) {
    // Diamond-cut finish, with crisp reflective flat planes across each glyph.
    const f=facets(p.u,p.v,(id==="chrome"?7:10)*(.6+k.detail*.8),13);
    dx+=f[0]*1.6;dy+=f[1]*1.6;rough=Math.max(.075,rough*.68);
  }
  const relief=.72+k.relief*.56, microGrain=.4+k.grain*1.2;
  const n=normal(dx*relief,dy*relief,Math.max(.18,n0[2]));
  const r=reflected(n),env=metalStudio(r,clamp(rough*(.52+.96*k.roughness),.035,.95))*(.55+.90*k.reflection);
  const grazing=Math.pow(1-clamp(n[2]),5), f0=metals[id]??metals.silver;
  const micro=shapeHash(p.x,p.y)-.5;
  const surface=(i:number)=>(f0[i]+(1-f0[i])*grazing)*
    (env*detail*(1+micro*microGrain*(slot===5?.12:.032))+.04);
  // Ambient term is reflected environment too; a conductor has no diffuse lobe.
  return output([surface(0),surface(1),surface(2)],p);
}

type Gem = {ior:number; absorption:Vec; tint:Vec; opacity:number};
const gems:Record<string,Gem>={
  ice:{ior:1.31,absorption:[1.45,.37,.10],tint:[.58,.90,1],opacity:.91},
  amethyst:{ior:1.545,absorption:[.83,2.5,.23],tint:[.78,.34,.97],opacity:.98},
  emerald:{ior:1.58,absorption:[3.0,.30,1.37],tint:[.17,.97,.45],opacity:.98},
  obsidian:{ior:1.5,absorption:[5.6,5.8,5.4],tint:[.11,.08,.13],opacity:1},
};
function gemShade(p:VariantPixel,id:string,slot:VariantSlot,size:number,k:Controls):RGBA {
  const gem=gems[id]??gems.ice,obsidian=id==="obsidian";
  const n0=contourNormal(p,size,slot===4?.125:.078,slot===4?1.25:.36);
  let dx=n0[0],dy=n0[1],rough=slot===4?.14:.085,volume=1,inclusion=0;
  if(slot===1) {
    // Lapidary terraces are larger, coherent rectangular cuts. The emerald
    // profile uses elongated, aligned step planes rather than round ice cells.
    const step=p.d/Math.max(1,size*.033);
    const terrace=Math.floor(step);
    const bevel=step-terrace;
    const plane=bevel<.28?1.15:bevel>.82?-.55:.12;
    dx=p.nx*plane;dy=p.ny*plane;
    const rect=Math.abs((p.u*5)%1-.5);dx+=(rect>.37?.34:-.11)*(id==="emerald"?1:.6);
    volume=.42+.26*Math.min(3,terrace);
  } else if(slot===2) {
    const f=facets(p.u,p.v,4+6*k.detail,91);
    dx+=f[0]*2.5;dy+=f[1]*2.5;volume=.73+Math.abs(f[0]+f[1])*.26;
    rough=.055;
  } else if(slot===3) {
    // Obsidian's broken faces curve like a conchoidal fracture; hard
    // crystalline stones instead present discrete broad irregular planes.
    if(obsidian){
      const u=p.u*7,v=p.v*7,r=Math.hypot(u-Math.floor(u)-.2,v-Math.floor(v)-.1);
      const wave=Math.sin(r*TAU*2.2);
      dx+=wave*.42;dy+=Math.cos(r*TAU*2.2)*.36;
      inclusion=.22*shapeNoise(p.u*7,p.v*7);
    }else{
      const f=facets(p.u,p.v,4,41),s=noiseSlope(p.u,p.v,15);
      dx+=f[0]*1.8+s[0]*.5;dy+=f[1]*1.8+s[1]*.5;
    }
    rough=.35;volume=1.25;
  } else if(slot===4) {
    // A cabochon is continuous, smoothly domed, with a single rounded
    // specular response and darker interior as its optical thickness grows.
    volume=1.35;rough=.12;
    const s=noiseSlope(p.u,p.v,4);dx+=s[0]*.18;dy+=s[1]*.18;
  } else if(slot===5) {
    // Frosted fractures are volumetric traces. Compare displaced fields
    // instead of stamping snowflakes or repeating white Voronoi outlines.
    const noise=shapeNoise(p.u*8+shapeNoise(p.u*3,p.v*5)*2,p.v*11);
    const crack=Math.exp(-Math.pow((noise-.50)/.018,2));
    const s=noiseSlope(p.u,p.v,31);dx+=s[0]*.6;dy+=s[1]*.6;
    inclusion=crack*(obsidian?.22:.72)+shapeNoise(p.u*36,p.v*36)*.1;
    rough=.42;volume=1.04;
  } else if(slot===6) {
    // Drusy surface: very small crystal planes with sparse sharp reflections,
    // rooted in the same material instead of a sprite layer over the letters.
    const f=facets(p.u,p.v,12+20*k.detail,177);dx+=f[0]*2.2;dy+=f[1]*2.2;
    inclusion=.17*shapeNoise(p.u*17,p.v*17);rough=.16;volume=.8;
  }
  const relief=.70+k.relief*.60;
  const n=normal(dx*relief,dy*relief,Math.max(.15,n0[2])),r=reflected(n);
  rough=clamp(rough*(1.50-k.clarity),.035,.6);
  const ndv=clamp(n[2]),f0=Math.pow((gem.ior-1)/(gem.ior+1),2);
  const fresnel=f0+(1-f0)*Math.pow(1-ndv,5);
  // Thickness-dependent transmission and absorption. This is a deterministic
  // 2.5D approximation; there is no actual scene behind a transparent PNG.
  const thickness=(.13+.86*smooth(p.d/(size*.13+1)))*volume;
  const path=thickness/(.54+.46*ndv);
  const refracted=normal(n[0]*(1/gem.ior-1),n[1]*(1/gem.ior-1),-1);
  const back=environment(refracted,rough+.15);
  const env=environment(r,rough);
  const direct=Math.pow(clamp(dot(r,KEY)),1/(.018+rough*rough*.6))*.94+
    Math.pow(clamp(dot(r,FILL)),1/(.012+rough*rough*.5))*.55;
  const shine=(env*fresnel+direct*(.3+fresnel))*1.55*(.45+k.reflection*1.1);
  const glimmer=slot===6?Math.pow(clamp(dot(r,RIM)),36)*.32:0;
  const channel=(i:number)=>{
    const transmitted=back*Math.exp(-gem.absorption[i]*path*(1.40-k.transmission*.80))*(.60+k.transmission*.80);
    const bulk=gem.tint[i]*(.08+.14*env)*(obsidian?.45:1);
    return (1-fresnel)*(transmitted*.68+bulk)+shine+
      inclusion*(obsidian?.18:.41)*(.55+k.fracture*.90)+glimmer;
  };
  const opacity=obsidian?1:clamp(gem.opacity+(0.5-k.transmission)*.27+(0.5-k.clarity)*.1,.65,1);
  return output([channel(0),channel(1),channel(2)],p,opacity);
}

/** Every preset creates its own manufacturing geometry before lighting.
 * The original raster is never modified; this fallback only supports older
 * consumers lacking text metadata. The Graphy dispatcher passes clean text
 * and font, so no styled silhouette is reused when creating a new preset. */
export function renderMineralVariant(base:FireRaster,id:string,slot:VariantSlot,size:number,
  text?:string,font?:string,options?:GraphyVariantOptions):FireRaster {
  const metal=id in metals,k=mineralControls(options);
  if(text===undefined||font===undefined)return variantRaster(base,size,{
    normalRadius:metal?.04:.024,
    shade:p=>metal?metalShade(p,id,slot,size,k):gemShade(p,id,slot,size,k),
  });
  const {mask,crystals}=mineralGeometry(text,font,id,slot,size,metal,options);
  const face=variantRaster(mask,size,{
    normalRadius:slot===1||slot===4?.033:slot===6?.012:.020,
    shade:p=>metal?metalShade(p,id,slot,size,k):gemShade(p,id,slot,size,k)
  });
  return compositeMineral(face,mask,crystals,metal,id,slot,size,options);
}
