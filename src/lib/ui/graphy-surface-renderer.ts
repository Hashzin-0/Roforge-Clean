import { GRAPHY_MATERIALS } from "./graphy-text-material";
import type { GraphyMaterialId } from "./graphy-text-types";
import type { FireRaster } from "./graphy-fire-renderer";

type RGB = [number, number, number];
type Surface = "metal" | "gem" | "film" | "space" | "neon" | "candy" |
  "earth" | "water" | "smoke" | "stellar" | "wood" | "stone" | "sand" | "electric";
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
function hash(x: number, y: number) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
function noise(x: number, y: number) {
  const a = Math.floor(x), b = Math.floor(y);
  let u = x - a, v = y - b;
  u = u*u*(3-2*u); v = v*v*(3-2*v);
  return (hash(a,b)*(1-u)+hash(a+1,b)*u)*(1-v) + (hash(a,b+1)*(1-u)+hash(a+1,b+1)*u)*v;
}
function rgb(hex: string): RGB {
  return [parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)];
}
function mix(a: RGB, b: RGB, t: number): RGB {
  return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
}
function ramp(stops: RGB[], t: number): RGB {
  const p=clamp(t)*(stops.length-1), i=Math.min(stops.length-2, Math.floor(p));
  return mix(stops[i],stops[i+1],p-i);
}
function spectrum(t: number): RGB {
  const h=((t%1)+1)%1*6, i=Math.floor(h), f=h-i;
  const c: RGB[]=[[255,67,92],[255,203,54],[74,242,151],[52,194,255],[124,87,255],[245,66,201],[255,67,92]];
  return mix(c[i],c[i+1],f);
}
/** Nearest crystal facet and distance to the next facet boundary. */
function facet(x: number, y: number) {
  const ix=Math.floor(x), iy=Math.floor(y);
  let first=Infinity, second=Infinity, tone=0;
  for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++) {
    const a=ix+i,b=iy+j, dx=a+.15+.7*hash(a,b)-x, dy=b+.15+.7*hash(a+71,b-19)-y;
    const d=dx*dx+dy*dy;
    if(d<first){second=first;first=d;tone=hash(a-32,b+17);}
    else if(d<second) second=d;
  }
  return {tone, edge:Math.sqrt(second)-Math.sqrt(first)};
}
/** Rasterizes a lit, bevelled surface inside the actual glyph mask. No background is painted. */
export function renderGraphySurface(text: string, font: string, id: GraphyMaterialId, size=160): FireRaster {
  const material=GRAPHY_MATERIALS[id], surface=(material.texture==="ice"?"gem":material.texture==="fire"?"metal":material.texture) as Surface;
  const mask=document.createElement("canvas"), mc=mask.getContext("2d",{willReadFrequently:true});
  if(!mc) throw new Error("Canvas indisponível.");
  mc.font=font;
  const value=text||"Texto", metrics=mc.measureText(value);
  const ascent=Math.ceil(metrics.actualBoundingBoxAscent||size*.8), descent=Math.ceil(metrics.actualBoundingBoxDescent||size*.22);
  const left=Math.ceil(size*.20), baseline=Math.ceil(size*.18)+ascent;
  const width=Math.min(2048,Math.max(32,Math.ceil(metrics.width)+2*left)), height=Math.min(1024,baseline+descent+Math.ceil(size*.23));
  mask.width=width;mask.height=height;mc.font=font;mc.textBaseline="alphabetic";mc.fillStyle="#fff";mc.fillText(value,left,baseline);
  const alpha=mc.getImageData(0,0,width,height).data, n=width*height;
  // Chamfer distance to the glyph boundary gives a stable bevel at every inner and outer edge.
  const dist=new Float32Array(n);
  for(let i=0;i<n;i++) dist[i]=alpha[i*4+3]>127?10000:0;
  for(let y=1;y<height-1;y++) for(let x=1;x<width-1;x++) {
    const i=y*width+x;
    dist[i]=Math.min(dist[i],dist[i-1]+1,dist[i-width]+1,dist[i-width-1]+1.414,dist[i-width+1]+1.414);
  }
  for(let y=height-2;y>0;y--) for(let x=width-2;x>0;x--) {
    const i=y*width+x;
    dist[i]=Math.min(dist[i],dist[i+1]+1,dist[i+width]+1,dist[i+width-1]+1.414,dist[i+width+1]+1.414);
  }
  const canvas=document.createElement("canvas"), ctx=canvas.getContext("2d");
  if(!ctx) throw new Error("Canvas indisponível.");
  canvas.width=width;canvas.height=height;
  const face=document.createElement("canvas");face.width=width;face.height=height;
  const fc=face.getContext("2d");if(!fc) throw new Error("Canvas indisponível.");
  const image=fc.createImageData(width,height), out=image.data;
  const palette=material.colors.map(rgb), edge=rgb(material.edge), dark=rgb(material.depth);
  const bevel=Math.max(2,size*(surface==="gem"?.055:.035));
  const metal=id==="gold"||id==="copper"||id==="bronze"||id==="silver"||id==="chrome";
  for(let y=1;y<height-1;y++) for(let x=1;x<width-1;x++) {
    const i=y*width+x, a=alpha[i*4+3]; if(!a) continue;
    const d=dist[i], bevelAmount=1-clamp(d/bevel);
    let nx=clamp((dist[i-1]-dist[i+1])*.5,-1,1)*bevelAmount;
    let ny=clamp((dist[i-width]-dist[i+width])*.5,-1,1)*bevelAmount;
    const u=(x-left)/size, v=(y-(baseline-ascent))/size;
    // Slight convexity makes studio strips bend over the face instead of looking like a flat gradient.
    ny+=(v-.38)*.27;
    const grain=hash(x,y)-.5;
    let color:RGB;
    if(surface==="metal" || metal) {
      const brush=noise(x*.055,y*1.8)-.5;
      nx+=brush*.035; ny+=brush*.06;
      const reflection=clamp(.52 + ny*.77 + nx*.32 + .15*Math.sin(v*10+nx*3));
      // Studio environment: dark horizon and two narrow softboxes.
      const strip=Math.exp(-Math.pow((reflection-.78)/.065,2))*.34+
        Math.exp(-Math.pow((reflection-.24)/.035,2))*.20;
      const light=clamp(reflection+strip+brush*.035+grain*.025);
      color=ramp(palette,light);
      if(id==="chrome") color=mix(color,[255,255,255],clamp(strip*1.7));
    } else if(surface==="gem" || surface==="film") {
      const cell=facet(u*9+v*2,v*9-u*2);
      if(surface==="film") {
        color=mix(spectrum(u*.31+v*.58+nx*.8+cell.tone*.10),[255,255,255],clamp(bevelAmount*.38));
      } else {
        color=ramp(palette,clamp(.18+cell.tone*.54+ny*.24+nx*.18));
        if(cell.edge<.028) color=mix(color,[220,250,255],.58);
      }
    } else if(surface==="earth") {
      const clod=facet(u*19,v*19), grit=hash(x,y), soil=noise(u*13,v*13);
      const light=clamp(.20+soil*.34+clod.tone*.25+(grit-.5)*.26);
      color=ramp(palette,light);
      if(clod.edge<.04) color=mix(color,dark,.52);
    } else if(surface==="water") {
      const warp=noise(u*5,v*5)*1.6;
      const wave=Math.sin(u*29+v*11+warp*6)*Math.sin(v*24-u*8+warp*4);
      const caustic=Math.pow(clamp(1-Math.abs(wave)*2.8),4);
      color=ramp(palette,clamp(.43+wave*.19+ny*.24+caustic*.38));
      color=mix(color,[220,255,255],caustic*.35);
    } else if(surface==="smoke") {
      const drift=noise(u*3,v*3)*2;
      const cloud=noise(u*7+drift,v*7)*.48+noise(u*17+drift,v*17)*.31+noise(u*38,v*38)*.21;
      color=ramp(palette,clamp(cloud*.90+ny*.16));
    } else if(surface==="stellar" || surface==="space") {
      const cloud=noise(u*3,v*3)*.48+noise(u*8,v*8)*.32+noise(u*21,v*21)*.20;
      color=ramp(palette,clamp(cloud*.88+ny*.16+.08));
      if(hash(x+31,y-18)>.9975) color=[236,246,255];
    } else if(surface==="wood") {
      const warp=noise(u*3,v*5)*.30+noise(u*8,v*12)*.045;
      const ring=Math.sin((u+warp)*100+Math.sin(v*5)*3);
      const pore=noise(x*.17,y*.8);
      color=ramp(palette,clamp(.46+ring*.16+(pore-.5)*.18+ny*.20));
    } else if(surface==="stone") {
      const cell=facet(u*12,v*12), vein=Math.abs(noise(u*6+noise(u*12,v*12),v*6)-.5);
      color=ramp(palette,clamp(.28+cell.tone*.26+hash(x,y)*.12+ny*.14));
      if(vein<.035) color=mix(color,[222,210,191],.58);
    } else if(surface==="sand") {
      const ripple=Math.sin(u*23+noise(u*4,v*4)*5+v*8);
      color=ramp(palette,clamp(.48+ripple*.13+(hash(x,y)-.5)*.35+ny*.18));
    } else if(surface==="electric") {
      const bolt=Math.abs(noise(u*10+noise(u*5,v*5)*3,v*12)-.5);
      color=ramp(palette,clamp(.27+ny*.15+noise(u*9,v*9)*.23+(bolt<.055?.46:0)));
    } else {
      color=ramp(palette,clamp(.42+ny*.43+nx*.23+Math.sin(v*9)*.12));
    }
    const lit=clamp(.52 - nx*.38 - ny*.68);
    if(bevelAmount>0) {
      color=mix(color,lit>.55?[255,249,226]:dark,bevelAmount*Math.abs(lit-.52)*1.35);
      if(d<1.5) color=mix(color,edge,.34);
    }
    const k=i*4;out[k]=clamp(color[0],0,255);out[k+1]=clamp(color[1],0,255);out[k+2]=clamp(color[2],0,255);out[k+3]=surface==="smoke"?Math.round(a*(.66+.30*noise(u*9,v*9))):a;
  }
  fc.putImageData(image,0,0);
  ctx.font=font;ctx.textBaseline="alphabetic";ctx.lineJoin="round";
  const depth=Math.max(2,Math.round(size*.045));
  ctx.fillStyle=material.depth;
  for(let k=depth;k>0;k--) ctx.fillText(value,left+k*.42,baseline+k);
  if(surface==="neon") {
    ctx.save();ctx.shadowColor=material.edge;ctx.shadowBlur=size*.10;ctx.drawImage(face,0,0);ctx.restore();
  }
  ctx.drawImage(face,0,0);
  return {canvas,baseline,left,fontAscent:metrics.fontBoundingBoxAscent||size*.8,fontDescent:metrics.fontBoundingBoxDescent||size*.2};
}
