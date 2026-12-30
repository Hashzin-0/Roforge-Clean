import { clamp, shapeHash, type GlyphMask } from "./graphy-shape";

/** One continuous, asymmetric liquid body per glyph. The original letter is
 * inverse-mapped into a tapering meniscus; no droplet sprite is repeated.
 * Counters and accents use the same map as the outside contour. */
export function waterDropShape(g:GlyphMask,text:string,font:string,size:number):HTMLCanvasElement {
  const canvas=document.createElement("canvas");canvas.width=g.width;canvas.height=g.height;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Canvas indisponível.");
  const measure=document.createElement("canvas").getContext("2d");
  if(!measure)throw new Error("Canvas indisponível.");
  measure.font=font;
  const out=ctx.createImageData(g.width,g.height),dst=out.data;
  let prefix="";
  Array.from(text||"Texto").forEach((ch,index)=>{
    const start=measure.measureText(prefix).width;prefix+=ch;
    if(/\s/u.test(ch))return;
    const m=measure.measureText(ch),cw=Math.max(1,m.width),pad=Math.ceil(size*.16);
    const sw=Math.ceil(cw+pad*2),sh=g.height,source=document.createElement("canvas");
    source.width=sw;source.height=sh;
    const sc=source.getContext("2d",{willReadFrequently:true});if(!sc)throw new Error("Canvas indisponível.");
    sc.font=font;sc.textBaseline="alphabetic";sc.lineJoin="round";sc.fillStyle="#fff";sc.strokeStyle="#fff";
    sc.lineWidth=size*.035;sc.strokeText(ch,pad,g.baseline);sc.fillText(ch,pad,g.baseline);
    const src=sc.getImageData(0,0,sw,sh).data;
    const ascent=m.actualBoundingBoxAscent||g.ascent,descent=m.actualBoundingBoxDescent||g.descent;
    const top=g.baseline-ascent,bottom=g.baseline+descent;
    const t0=top-size*(.10+.10*shapeHash(index,13)),t1=bottom+size*(.055+.045*shapeHash(index,27));
    const cx=g.left+start+cw*.5,sign=shapeHash(index,38)>.5?1:-1;
    const x0=Math.max(1,Math.floor(cx-cw*.76-pad*.20)),x1=Math.min(g.width-1,Math.ceil(cx+cw*.76+pad*.20));
    for(let y=Math.max(1,Math.floor(t0));y<Math.min(g.height-1,Math.ceil(t1));y++){
      const t=clamp((y-t0)/(t1-t0)),taper=.30+.76*Math.pow(Math.sin(Math.PI*.5*t),.66);
      const foot=1-.18*Math.pow(clamp((t-.83)/.17),2);
      const scale=taper*foot,shift=sign*cw*(.17*Math.sin(t*Math.PI*1.25)-.04*t);
      const sy=top+t*(bottom-top),iy=Math.floor(sy),fy=sy-iy;
      if(iy<0||iy>=sh-1)continue;
      for(let x=x0;x<x1;x++){
        const sx=(x-cx-shift)/scale+cw*.5+pad,ix=Math.floor(sx),fx=sx-ix;
        if(ix<0||ix>=sw-1)continue;
        const i=(iy*sw+ix)*4;
        const a=(src[i+3]*(1-fx)+src[i+7]*fx)*(1-fy)+(src[i+sw*4+3]*(1-fx)+src[i+sw*4+7]*fx)*fy;
        const o=(y*g.width+x)*4;
        if(a>dst[o+3]){dst[o]=dst[o+1]=dst[o+2]=255;dst[o+3]=a;}
      }
    }
  });
  ctx.putImageData(out,0,0);return canvas;
}
