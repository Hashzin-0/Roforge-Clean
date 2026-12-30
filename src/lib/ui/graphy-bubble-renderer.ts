import { clamp, glyphMask, insideDistance, pixelsOf, shapeHash } from "./graphy-shape";
import type { FireRaster } from "./graphy-fire-renderer";

type Bubble={x:number;y:number;r:number;variant:number};
/** Thin-film interference on a spherical surface. The center remains
 * translucent; Fresnel reflection strengthens the rim and studio glints. */
function bubbleSprite(variant:number) {
  const n=96,c=document.createElement("canvas");c.width=c.height=n;
  const ctx=c.getContext("2d");if(!ctx)throw new Error("Canvas indisponível.");
  const im=ctx.createImageData(n,n),out=im.data;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=(x+.5-n/2)/(n/2-1),v=(y+.5-n/2)/(n/2-1),r2=u*u+v*v;
    if(r2>=1)continue;
    const z=Math.sqrt(1-r2),rim=Math.pow(1-z,2.5);
    const thickness=245+91*Math.sin(u*2.5+v*3.4+variant*1.1)+
      37*Math.sin(v*8-u*3+variant*.7)+34*(1-z);
    const ir=(lambda:number)=>.5+.5*Math.cos(4*Math.PI*1.33*thickness*z/lambda+Math.PI);
    const rgb=[ir(650),ir(530),ir(450)];
    // A broad soft reflection and two curved narrow highlights.
    const soft=Math.exp(-((u+.38)**2/.17+(v+.48)**2/.035));
    const arc=Math.exp(-Math.pow((Math.sqrt(r2)-.82)/.035,2))*
      clamp((-u-v-.10)*1.35);
    const glint=clamp(soft*.50+arc*.88);
    const edge=clamp((1-Math.sqrt(r2))*n*.55),k=(y*n+x)*4;
    for(let j=0;j<3;j++)out[k+j]=Math.round(255*((.12+.88*rgb[j])*(1-glint)+glint));
    out[k+3]=Math.round(255*edge*clamp(.18+rim*.87+glint*.72));
  }
  ctx.putImageData(im,0,0);return c;
}
/** Pack connected film spheres along the glyph's actual strokes. No solid
 * text is painted beneath them: the spheres themselves form the lettering. */
export function renderGraphyBubble(text:string,font:string,size=160,foam=false):FireRaster {
  const g=glyphMask(text,font,size,.26,.26,.30),{width:w,height:h,baseline,left}=g;
  const alpha=pixelsOf(g.canvas),dist=insideDistance(alpha,w,h),bubbles:Bubble[]=[];
  const step=Math.max(2,size*(foam?.036:.083));
  for(let y=0,row=0;y<h;y+=step,row++)for(let x=0,col=0;x<w;x+=step,col++){
    const px=x+(shapeHash(col,row)-.5)*step*.62,py=y+(shapeHash(col+31,row)-.5)*step*.62;
    const ix=Math.round(px),iy=Math.round(py);
    if(ix<0||iy<0||ix>=w||iy>=h)continue;
    const d=dist[iy*w+ix];if(d<1)continue;
    const random=shapeHash(col+9,row-4);
    const r=Math.min(size*(foam?.047:.135),d+size*.018,
      size*(foam?.020+.026*random:.055+.090*random));
    if(r>=1.5)bubbles.push({x:px,y:py,r,variant:Math.floor(shapeHash(col-7,row+11)*6)%6});
  }
  // Large films first, then smaller bubbles fill the spaces between them.
  bubbles.sort((a,b)=>b.r-a.r);
  const sprites=Array.from({length:6},(_,i)=>bubbleSprite(i));
  const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Canvas indisponível.");
  for(const b of bubbles)ctx.drawImage(sprites[b.variant],b.x-b.r,b.y-b.r,b.r*2,b.r*2);
  return {canvas,baseline,left,fontAscent:g.fontAscent,fontDescent:g.fontDescent};
}
