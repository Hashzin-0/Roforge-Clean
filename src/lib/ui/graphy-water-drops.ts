import { glyphMask, insideDistance, pixelsOf, shapeHash } from "./graphy-shape";
import type { FireRaster } from "./graphy-fire-renderer";

/** Droplets, not a blue fill: each teardrop is a little refracting volume.
 * The glyph is only a placement guide and is never drawn into the result. */
export function renderGraphyWaterDrops(text:string,font:string,size=160):FireRaster {
  const g=glyphMask(text,font,size,.35,.30,.34),{width:w,height:h,baseline,left}=g;
  const d=insideDistance(pixelsOf(g.canvas),w,h);
  const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Canvas indisponível.");
  const step=Math.max(3,size*.073);
  for(let y=0,row=0;y<h;y+=step,row++)for(let x=0,col=0;x<w;x+=step,col++){
    const px=x+(shapeHash(col,row)-.5)*step*.95,py=y+(shapeHash(col+31,row)-.5)*step*.95;
    const ix=Math.round(px),iy=Math.round(py);
    if(ix<1||iy<1||ix>=w-1||iy>=h-1)continue;
    const depth=d[iy*w+ix];if(depth<1)continue;
    const r=Math.min(depth+size*.015,size*(.034+.043*shapeHash(col+7,row+4)));
    if(r<1.4)continue;
    ctx.save();ctx.translate(px,py);ctx.rotate((shapeHash(col-9,row+3)-.5)*.58);
    const grad=ctx.createRadialGradient(-r*.38,-r*.30,r*.04,r*.25,r*.18,r*1.6);
    grad.addColorStop(0,"rgba(231,255,255,.98)");grad.addColorStop(.19,"rgba(103,231,255,.92)");
    grad.addColorStop(.49,"rgba(17,144,206,.84)");grad.addColorStop(.78,"rgba(3,71,145,.89)");
    grad.addColorStop(1,"rgba(100,225,255,.90)");
    ctx.beginPath();ctx.moveTo(0,-r*1.65);
    ctx.bezierCurveTo(r*.13,-r*.83,r*.98,-r*.27,r*.94,r*.43);
    ctx.bezierCurveTo(r*.91,r*1.23,-r*.83,r*1.28,-r*.96,r*.45);
    ctx.bezierCurveTo(-r*1.03,-r*.12,-r*.17,-r*.89,0,-r*1.65);
    ctx.closePath();ctx.fillStyle=grad;ctx.fill();
    ctx.fillStyle="rgba(235,255,255,.84)";ctx.beginPath();
    ctx.ellipse(-r*.39,r*.08,r*.16,r*.32,-.36,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }
  return {canvas,baseline,left,fontAscent:g.fontAscent,fontDescent:g.fontDescent};
}
