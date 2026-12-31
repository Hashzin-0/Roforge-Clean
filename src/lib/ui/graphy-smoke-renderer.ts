import { clamp, deformMask, glyphMask, pixelsOf, shapeHash, shapeNoise } from "./graphy-shape";
import type { FireRaster } from "./graphy-fire-renderer";

/** Advect a continuous density field from the glyphs. Smoke is a volume with
 * soft, turbulent edges, not a gray font with decorative curls on top. */
export function renderGraphySmoke(text:string,font:string,size=160):FireRaster {
  const g=glyphMask(text,font,size,1.02,.24,.44),{width:w,height:h,baseline,left}=g;
  const warped=deformMask(g.canvas,(x,y)=>{
    const u=x/size,v=y/size;
    return [x+size*(shapeNoise(u*4+v*1.6,v*4)-.5)*.085,
      y+size*(shapeNoise(u*6+8,v*5)-.5)*.055];
  });
  const source=pixelsOf(warped),density=new Float32Array(w*h);
  for(let y=h-2;y>=0;y--)for(let x=1;x<w-1;x++){
    const u=x/size,v=y/size,i=y*w+x;
    // A spatially coherent wind bends each rising plume; diffusion softens
    // the sides. The source is the warped glyph, including its counters.
    const wind=.52*Math.sin(u*7+v*5+1.6*Math.sin(v*6))+
      .27*Math.sin(u*17-v*9)+.11*Math.sin(u*31+v*17);
    const sx=clamp(x+wind,1,w-2),ix=Math.floor(sx),f=sx-ix,below=(y+1)*w+ix;
    const adv=density[below]*(1-f)+density[below+1]*f;
    const diff=(density[below-1]+density[below+1])*.5;
    const rise=(adv*.88+diff*.12)*Math.exp(-(1.6+2.5*shapeNoise(u*8,v*4))/size);
    const ink=source[i*4+3]/255;
    density[i]=Math.max(rise,ink*(.79+.21*shapeNoise(u*13,v*11)));
  }
  const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Canvas indisponível.");
  const image=ctx.createImageData(w,h),out=image.data;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=y*w+x,d=density[i];if(d<.015)continue;
    const u=x/size,v=y/size,warp=shapeNoise(u*3.7,v*4.2)*2;
    const cloud=shapeNoise(u*8+warp,v*7)*.56+
      shapeNoise(u*18+warp*2,v*15)*.29+shapeNoise(u*39+warp*3,v*28)*.15;
    const lit=clamp(.24+d*.25+cloud*.43+(density[i+w]-density[i-w])*.35);
    const k=i*4,grain=(shapeHash(x,y)-.5)*5;
    out[k]=clamp(39+174*lit+grain,0,255);
    out[k+1]=clamp(47+177*lit+grain,0,255);
    out[k+2]=clamp(60+181*lit+grain,0,255);
    out[k+3]=Math.round(255*clamp(d*(.33+.67*cloud)*1.13));
  }
  ctx.putImageData(image,0,0);
  return {canvas,baseline,left,fontAscent:g.fontAscent,fontDescent:g.fontDescent};
}
