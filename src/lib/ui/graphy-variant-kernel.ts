import { clamp, insideDistance, pixelsOf, shapeNoise, shapeHash } from "./graphy-shape";
import type { FireRaster } from "./graphy-fire-renderer";
export { clamp, shapeNoise, shapeHash };
export type VariantSlot = 1|2|3|4|5|6;
export type VariantPixel = {
  x:number;y:number;u:number;v:number;r:number;g:number;b:number;a:number;
  d:number;nx:number;ny:number;
};
export type VariantStyle = {
  /** Optional distance-field derivative radius for smoothly rounded solids. */
  normalRadius?:number;
  /** Inverse mapping in source pixel coordinates. */
  warp?:(x:number,y:number,u:number,v:number)=>[number,number];
  /** Return unpremultiplied RGBA in 0..255. Alpha is preserved unless changed. */
  shade?:(p:VariantPixel)=>[number,number,number,number];
};
export const smooth=(n:number)=>{const t=clamp(n);return t*t*(3-2*t);};
/** Bounded raster remapping. Bilinear interpolation is performed in
 * premultiplied alpha so transparent halos do not acquire black fringes. */
export function variantRaster(base:FireRaster,size:number,style:VariantStyle):FireRaster {
  const src=pixelsOf(base.canvas),w=base.canvas.width,h=base.canvas.height;
  const dist=insideDistance(src,w,h),canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Canvas indisponível.");
  const im=ctx.createImageData(w,h),out=im.data,top=base.baseline-size*.72;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const u=(x-base.left)/size,v=(y-top)/size;
    const [sx,sy]=style.warp?style.warp(x,y,u,v):[x,y];
    if(sx<0||sy<0||sx>=w-1||sy>=h-1)continue;
    const ix=Math.floor(sx),iy=Math.floor(sy),fx=sx-ix,fy=sy-iy,i=(iy*w+ix)*4;
    const ids=[i,i+4,i+w*4,i+w*4+4],weights=[(1-fx)*(1-fy),fx*(1-fy),(1-fx)*fy,fx*fy];
    let a=0,r=0,g=0,b=0;
    for(let k=0;k<4;k++){const q=ids[k],aw=src[q+3]*weights[k];a+=aw;r+=src[q]*aw;g+=src[q+1]*aw;b+=src[q+2]*aw;}
    if(a<.5)continue;
    r/=a;g/=a;b/=a;
    if(style.shade){
      const p=iy*w+ix,rad=Math.max(1,Math.round((style.normalRadius??0)*size));
      const left=dist[iy*w+Math.max(0,ix-rad)],right=dist[iy*w+Math.min(w-1,ix+rad)];
      const above=dist[Math.max(0,iy-rad)*w+ix],below=dist[Math.min(h-1,iy+rad)*w+ix];
      const col=style.shade({x,y,u,v,r,g,b,a,d:dist[p],
        nx:clamp((left-right)/(2*rad),-1,1),
        ny:clamp((above-below)/(2*rad),-1,1)});
      [r,g,b,a]=col;
    }
    const o=(y*w+x)*4;out[o]=clamp(r,0,255);out[o+1]=clamp(g,0,255);out[o+2]=clamp(b,0,255);out[o+3]=clamp(a,0,255);
  }
  ctx.putImageData(im,0,0);return {...base,canvas};
}
