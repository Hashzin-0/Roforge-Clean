import type { FireRaster } from "./graphy-fire-renderer";
import { pixelsOf } from "./graphy-shape";
import { clamp, smooth, shapeNoise, shapeHash, variantRaster, type VariantSlot } from "./graphy-variant-kernel";

type RGB = [number, number, number];
type Wax = {
  body: RGB; thin: RGB; shadow: RGB;
  compression: number; flow: number; width: number; spacing: number;
  warp: number; relief: number; roughness: number; sss: number;
};

/** The six recipes change viscosity, surface curvature, bulk scattering and
 * runoff geometry independently. Colours describe different types of wax;
 * they do not stand in for geometry or illumination. */
const waxes: Record<VariantSlot, Wax> = {
  // Parafina firme: cold, satin, short solidified runoff.
  1: {body:[237,228,212],thin:[255,227,170],shadow:[129,102,76],compression:1.75,flow:.10,width:.085,spacing:.77,warp:.018,relief:.098,roughness:.66,sss:.30},
  // Parafina derretida: broad liquid folds and meniscus, creamy body.
  2: {body:[244,219,167],thin:[255,195,96],shadow:[126,77,32],compression:1.38,flow:.29,width:.128,spacing:1.02,warp:.068,relief:.14,roughness:.32,sss:.59},
  // Cera de abelha: golden translucent solid with irregular gathered lobes.
  3: {body:[219,168,70],thin:[255,201,75],shadow:[104,59,16],compression:1.52,flow:.16,width:.103,spacing:.81,warp:.047,relief:.122,roughness:.51,sss:.75},
  // Escorrimento cristalizado: slender cooled trails, longitudinal texture.
  4: {body:[220,210,193],thin:[241,208,165],shadow:[107,93,79],compression:1.30,flow:.34,width:.052,spacing:.72,warp:.046,relief:.082,roughness:.73,sss:.27},
  // Lacre: pressed almost flat, dense red material and collapsed edges.
  5: {body:[180,43,39],thin:[255,99,59],shadow:[52,9,15],compression:2.10,flow:.055,width:.141,spacing:1.02,warp:.086,relief:.062,roughness:.42,sss:.37},
  // Cera perolada: thick rounded drapery, pale cool body and warm thin edges.
  6: {body:[233,220,228],thin:[255,204,183],shadow:[119,91,114],compression:1.57,flow:.23,width:.122,spacing:.92,warp:.058,relief:.153,roughness:.29,sss:.71},
};

function mix(a:RGB,b:RGB,t:number):RGB {
  const w=clamp(t);
  return [a[0]*(1-w)+b[0]*w,a[1]*(1-w)+b[1]*w,a[2]*(1-w)+b[2]*w];
}

/** Water-tight, capillary-shaped runoff joined to the existing mass. A
 * flared root widens into the body, the stream narrows, then gathers volume
 * at its tip. The two sides are deliberately asymmetric. No stamped droplets. */
function runoff(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,l:number,bend:number,slot:VariantSlot,q:number) {
  const thin=slot===4, pressed=slot===5, root=pressed?1.48:1.12;
  const neck=thin?.22:slot===2?.64:slot===6?.53:.38;
  const bulb=pressed?.92:thin?.68:slot===3?1.07:.78;
  ctx.beginPath();
  ctx.moveTo(x-r*root,y-r*.59);
  ctx.bezierCurveTo(x-r*1.09,y+r*.20,x+bend*.12-r*neck,y+l*.30,x+bend*.58-r*neck,y+l*.63);
  ctx.bezierCurveTo(x+bend-r*bulb,y+l*.78,x+bend-r*bulb*(.92+q*.12),y+l,x+bend+r*.11,y+l);
  ctx.bezierCurveTo(x+bend+r*bulb,y+l*(.99-q*.07),x+bend+r*bulb*.86,y+l*.78,x+bend*.68+r*neck*.85,y+l*.56);
  ctx.bezierCurveTo(x+bend*.28+r*neck,y+l*.28,x+r*.78,y+r*.22,x+r*root,y-r*.61);
  ctx.closePath();ctx.fill();
}

/** Gravity and viscosity bend the actual inherited shape and add a sparse
 * set of broad, connected runoff paths. Existing long decorating drips are
 * compressed before sculpting so the effect never becomes a repeated fringe. */
function sculpt(base:FireRaster,slot:VariantSlot,size:number,style:Wax):FireRaster {
  const warped=variantRaster(base,size,{warp:(x,y,u,v)=>{
    const sag=clamp((y-base.baseline+size*.02)/(size*.15));
    const broad=shapeNoise(u*2.1+slot*4,v*3.4)-.5;
    const short=shapeNoise(u*6.8+slot*11,v*4.4)-.5;
    const drift=slot===4?shapeNoise(u*9+slot,v*1.7)-.5:short;
    // The seal has a flattened impression; molten wax develops broad waves;
    // cooled wax has much smaller irregularity. Smooth changes preserve holes.
    const dx=size*style.warp*(broad*.76+drift*.24)*(slot===5?1.3:1);
    const compress=(style.compression-1)*Math.max(0,y-base.baseline)*smooth(sag);
    const dy=compress+size*style.warp*(shapeNoise(u*3.5,v*2.3+slot*9)-.5)*(.5+.5*sag);
    return [x+dx,y+dy];
  }});
  const {canvas}=warped,w=canvas.width,h=canvas.height,src=pixelsOf(canvas);
  const ctx=canvas.getContext("2d");
  if(!ctx)return warped;
  // Locate the actual painted silhouette; spaces never receive runoff.
  const bottom=new Int32Array(w);bottom.fill(-1);
  let min=w,max=0;
  for(let x=2;x<w-2;x++){
    for(let y=h-3;y>1;y--)if(src[(y*w+x)*4+3]>160){bottom[x]=y;min=Math.min(min,x);max=Math.max(max,x);break;}
  }
  if(max<=min)return warped;
  ctx.fillStyle="#fff";
  const pitch=Math.max(7,style.spacing*size);
  // A deterministic sequence of spaced heat regions independent of the
  // number of letters. Adjust to a broad supporting section of the contour.
  for(let nominal=min+pitch*.24,n=0;nominal<max;nominal+=pitch,n++){
    const seed=shapeHash(n+slot*19,77),s2=shapeHash(n+slot*17,53);
    const center=Math.round(nominal+(seed-.5)*pitch*.66);
    const r=Math.max(1.4,size*style.width*(.64+.43*s2));
    let bestX=-1,bestY=-1,best=-Infinity;
    for(let d=-Math.round(pitch*.22);d<=pitch*.22;d+=Math.max(1,Math.round(size*.013))){
      const x=center+d;
      if(x-r<min||x+r>max||x<2||x>=w-2)continue;
      const y=bottom[x];
      if(y<1)continue;
      const a=bottom[Math.round(x-r*.57)],b=bottom[Math.round(x+r*.57)];
      if(a<0||b<0||Math.abs(y-a)>r*.7||Math.abs(y-b)>r*.7)continue;
      const yy=Math.max(1,Math.round(y-r*.47));
      if(src[(yy*w+x)*4+3]<160)continue;
      const score=(y/base.baseline)*.40-(Math.abs(y-a)+Math.abs(y-b))/Math.max(1,r)
        -Math.abs(d)/pitch*.30 + shapeHash(x+slot*13,n)*.08;
      if(score>best){best=score;bestX=x;bestY=y;}
    }
    if(bestX<0)continue;
    const len=Math.min(h-bestY-3,size*style.flow*(.45+.73*seed));
    if(len<Math.max(2,r*.23))continue;
    const bend=(s2-.47)*size*(slot===2||slot===6?.167:slot===5?.06:.088);
    runoff(ctx,bestX,bestY,r,len,bend,slot,s2);
  }
  return warped;
}

/** 2.5D approximation of a wax dielectric. The distance from every edge
 * is a proxy for thickness; curved slopes supply a true directional normal
 * field, then broad reflection and transmitted warm light vary with depth.
 * This is not a static gradient, nor a physical volumetric path tracer. */
export function renderWaxVariant(base:FireRaster,id:string,slot:VariantSlot,size:number):FireRaster {
  if(id!=="candleWax")return base;
  const style=waxes[slot],geometry=sculpt(base,slot,size,style);
  return variantRaster(geometry,size,{shade:p=>{
    const {x,y,u,v,d,a}=p;
    const radius=Math.max(2,size*style.relief);
    const depth=clamp(d/radius);
    // Rounded height profile h = sqrt(1-(1-t)^2), capped slope at the
    // silhouette to avoid a hard rim. The negative-space edges are retained.
    const profile=Math.sqrt(Math.max(0,1-(1-depth)*(1-depth)));
    const slope=Math.min(2.7,1.15*(1-depth)/Math.max(.22,profile));
    let nx=p.nx*slope,ny=p.ny*slope;
    const roll=shapeNoise(u*4.3+slot*8,v*2.9)-.5,
      grain=shapeNoise(u*18.3+slot*2,v*22.7)-.5;
    // Different flows, not random noise painted on an otherwise rigid glyph.
    if(slot===2||slot===6){
      const riverPhase=u*(slot===2?21:13)+shapeNoise(u*3.1,v*1.7+slot)*4+v*1.7;
      nx+=Math.cos(riverPhase)*.23*profile;
      ny+=Math.sin(riverPhase)*.10*profile;
    }else if(slot===4){
      const stria=shapeNoise(u*27+shapeNoise(u*5,v*3)*1.6,v*.95);
      nx+=(stria-.5)*.29*profile;
      ny+=grain*.12*profile;
    }else if(slot===5){
      const press=shapeNoise(u*5+slot*10,v*5);
      nx+=(press-.5)*.38*profile;
      ny+=roll*.37*profile;
    }else{
      nx+=roll*(slot===1?.12:.20)*profile;
      ny+=grain*(slot===1?.06:.15)*profile;
    }
    const inv=1/Math.hypot(nx,ny,1);nx*=inv;ny*=inv;
    const nz=inv;
    const key=Math.max(0,nx*(-.46)+ny*(-.54)+nz*.706);
    const fill=Math.max(0,nx*.74+ny*.21+nz*.639);
    const back=Math.max(0,nx*.54+ny*.72+nz*.43);
    const light=clamp(.18+.76*key+.14*fill);
    const mottled=slot===3?roll*.06:slot===4?grain*.025:roll*.022;
    let color=mix(style.shadow,style.body,clamp(light+mottled));
    // Thickness-dependent spectral attenuation (warm diffusion and transmission
    // in thin wax), not a uniform white outline. No metallic specular tint.
    const transmitted=Math.exp(-2.1*profile)*style.sss*(.35+.65*back);
    color=mix(color,style.thin,transmitted);
    const gloss=Math.pow(Math.max(0,nx*(-.25)+ny*(-.31)+nz*.917),4+35*(1-style.roughness));
    const fresnel=.035+.965*Math.pow(1-nz,5);
    const softbox=(.13+fresnel*.16)*(1-style.roughness*.62)*gloss;
    color=mix(color,[255,251,238],softbox);
    let noise=(shapeHash(x+slot*81,y*2)-.5)*(slot===4?2.7:slot===1?1.9:.82);
    if(slot===3)noise+=grain*3.8;
    return [color[0]+noise,color[1]+noise,color[2]+noise,a];
  }});
}
