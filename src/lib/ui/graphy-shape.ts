/** Shared, deterministic geometry for Graphy. All geometry lives in the glyph's
 * alpha mask; lighting is applied afterwards, so the effect changes the silhouette. */
export const clamp = (v:number, lo=0, hi=1) => Math.max(lo,Math.min(hi,v));
export function shapeHash(x:number,y:number) {
  let n=Math.imul(x,374761393)+Math.imul(y,668265263);
  n=Math.imul(n^(n>>>13),1274126177);
  return ((n^(n>>>16))>>>0)/4294967295;
}
export function shapeNoise(x:number,y:number) {
  const ix=Math.floor(x),iy=Math.floor(y);
  let u=x-ix,v=y-iy;u=u*u*(3-2*u);v=v*v*(3-2*v);
  const a=shapeHash(ix,iy),b=shapeHash(ix+1,iy),c=shapeHash(ix,iy+1),d=shapeHash(ix+1,iy+1);
  return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;
}
export type GlyphMask = {
  canvas:HTMLCanvasElement; width:number; height:number; baseline:number; left:number;
  ascent:number; descent:number; fontAscent:number; fontDescent:number;
};
export function glyphMask(text:string,font:string,size:number,top:number,bottom:number,side:number):GlyphMask {
  const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d",{willReadFrequently:true});
  if(!ctx) throw new Error("Canvas indisponível.");
  ctx.font=font;
  const value=text||"Texto",m=ctx.measureText(value);
  const ascent=Math.ceil(m.actualBoundingBoxAscent||size*.8),descent=Math.ceil(m.actualBoundingBoxDescent||size*.22);
  const left=Math.ceil(size*side+Math.max(0,m.actualBoundingBoxLeft||0));
  const baseline=Math.ceil(size*top)+ascent;
  canvas.width=Math.min(2048,Math.max(32,Math.ceil(m.width)+left+Math.ceil(size*side)));
  canvas.height=Math.min(1024,Math.max(32,baseline+descent+Math.ceil(size*bottom)));
  ctx.font=font;ctx.textBaseline="alphabetic";ctx.fillStyle="#fff";ctx.fillText(value,left,baseline);
  return {canvas,width:canvas.width,height:canvas.height,baseline,left,ascent,descent,
    fontAscent:m.fontBoundingBoxAscent||size*.8,fontDescent:m.fontBoundingBoxDescent||size*.2};
}
export function pixelsOf(canvas:HTMLCanvasElement) {
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  if(!ctx) throw new Error("Canvas indisponível.");
  return ctx.getImageData(0,0,canvas.width,canvas.height).data;
}
/** Distance to the transparent boundary, including holes inside the letter. */
export function insideDistance(rgba:Uint8ClampedArray,w:number,h:number) {
  const d=new Float32Array(w*h);
  for(let i=0;i<d.length;i++) d[i]=rgba[i*4+3]>127?1e4:0;
  for(let y=1;y<h-1;y++) for(let x=1;x<w-1;x++){
    const i=y*w+x;
    d[i]=Math.min(d[i],d[i-1]+1,d[i-w]+1,d[i-w-1]+1.414,d[i-w+1]+1.414);
  }
  for(let y=h-2;y>0;y--) for(let x=w-2;x>0;x--){
    const i=y*w+x;
    d[i]=Math.min(d[i],d[i+1]+1,d[i+w]+1,d[i+w-1]+1.414,d[i+w+1]+1.414);
  }
  return d;
}
/** Inverse displacement with bilinear alpha sampling. It moves the actual edge,
 * not just a texture painted inside the original font. */
export function deformMask(source:HTMLCanvasElement, displacement:(x:number,y:number)=>[number,number]) {
  const w=source.width,h=source.height,src=pixelsOf(source);
  const dest=document.createElement("canvas");dest.width=w;dest.height=h;
  const ctx=dest.getContext("2d",{willReadFrequently:true});
  if(!ctx) throw new Error("Canvas indisponível.");
  const image=ctx.createImageData(w,h),out=image.data;
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const [sx,sy]=displacement(x,y);
    if(sx<0||sy<0||sx>=w-1||sy>=h-1) continue;
    const ix=Math.floor(sx),iy=Math.floor(sy),u=sx-ix,v=sy-iy;
    const i=(iy*w+ix)*4, a=(src[i+3]*(1-u)+src[i+7]*u)*(1-v)+(src[i+w*4+3]*(1-u)+src[i+w*4+7]*u)*v;
    if(a<1)continue;
    const k=(y*w+x)*4;out[k]=out[k+1]=out[k+2]=255;out[k+3]=a;
  }
  ctx.putImageData(image,0,0);return dest;
}
export function topAt(rgba:Uint8ClampedArray,w:number,h:number,x:number) {
  const px=Math.round(x);
  if(px<0||px>=w)return h;
  for(let y=0;y<h;y++) if(rgba[(y*w+px)*4+3]>160)return y;
  return h;
}
