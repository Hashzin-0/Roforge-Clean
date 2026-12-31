import { clamp, deformMask, glyphMask, pixelsOf, shapeHash, shapeNoise, topAt, type GlyphMask } from "./graphy-shape";

export type SurfaceProfile = "metal"|"gem"|"film"|"space"|"neon"|"candy"|"earth"|"water"|"smoke"|"stellar"|"wood"|"stone"|"sand"|"electric"|"wax";
function bottomAt(p:Uint8ClampedArray,w:number,h:number,x:number) {
  if(x<0||x>=w)return -1;
  for(let y=h-1;y>=0;y--)if(p[(y*w+Math.floor(x))*4+3]>160)return y;
  return -1;
}
function curl(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,length:number,side:number) {
  ctx.beginPath();ctx.moveTo(x-r,y+r);
  ctx.bezierCurveTo(x-r*1.5,y-length*.38,x+side*length*.75-r,y-length*.49,x+side*length*.46,y-length*.80);
  ctx.bezierCurveTo(x+side*length*.25,y-length*1.07,x-side*length*.10,y-length*.82,x+side*length*.14,y-length*.78);
  ctx.bezierCurveTo(x+side*length*.38,y-length*.72,x+side*length*.57,y-length*.82,x+side*length*.58,y-length*.62);
  ctx.bezierCurveTo(x+side*length*.56,y-length*.39,x+r,y-length*.23,x+r,y+r);
  ctx.closePath();ctx.fill();
}
function shard(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,lean:number) {
  ctx.beginPath();ctx.moveTo(x-w,y+h*.19);ctx.lineTo(x-w*.77+lean*.3,y-h*.43);
  ctx.lineTo(x+lean,y-h);ctx.lineTo(x+w*.72+lean*.35,y-h*.53);
  ctx.lineTo(x+w,y+h*.19);ctx.closePath();ctx.fill();
}
function drip(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,lean:number) {
  ctx.beginPath();ctx.moveTo(x-w,y-h*.19);
  ctx.bezierCurveTo(x-w*.45,y+h*.18,x+lean-w*.9,y+h*.62,x+lean-w*.52,y+h*.83);
  ctx.bezierCurveTo(x+lean-w*.2,y+h*1.08,x+lean+w*.62,y+h*1.04,x+lean+w*.62,y+h*.77);
  ctx.bezierCurveTo(x+lean+w*.5,y+h*.49,x+w*.45,y+h*.14,x+w,y-h*.19);
  ctx.closePath();ctx.fill();
}
function coronaRay(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,lean:number) {
  ctx.beginPath();ctx.moveTo(x-w,y+h*.12);
  ctx.bezierCurveTo(x-w*.42,y-h*.28,x+lean*.72,y-h*.59,x+lean,y-h);
  ctx.bezierCurveTo(x+lean*.84,y-h*.45,x+w*.42,y-h*.16,x+w,y+h*.12);
  ctx.closePath();ctx.fill();
}
function bolt(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,lean:number) {
  ctx.beginPath();ctx.moveTo(x-w,y+h*.15);ctx.lineTo(x+lean*.3-w*.55,y-h*.36);
  ctx.lineTo(x+lean*.08-w*.30,y-h*.34);ctx.lineTo(x+lean,y-h);
  ctx.lineTo(x+lean*.54+w*.25,y-h*.53);ctx.lineTo(x+lean*.77+w*.45,y-h*.55);
  ctx.lineTo(x+w,y+h*.15);ctx.closePath();ctx.fill();
}
/** Shape first, material shading second. Water drips, smoke curls, crystal
 * facets and electrical branches change the actual alpha silhouette. */
export function shapeSurface(text:string,font:string,size:number,p:SurfaceProfile):GlyphMask {
  const vapor=p==="smoke",liquid=p==="water",crystal=p==="gem",electric=p==="electric",
    corona=p==="stellar"||p==="space",rough=p==="earth"||p==="stone"||p==="sand",wax=p==="wax";
  const top=vapor?.91:crystal||electric||corona?.52:liquid?.42:.20;
  const bottom=wax?.52:liquid?.28:vapor?.24:corona?.33:.20;
  const g=glyphMask(text,font,size,top,bottom,vapor?.51:crystal||electric||corona?.38:.25);
  const {width:w,height:h,baseline,left}=g,source=pixelsOf(g.canvas);
  const shape=document.createElement("canvas");shape.width=w;shape.height=h;
  const ctx=shape.getContext("2d");if(!ctx)throw new Error("Canvas indisponível.");
  ctx.fillStyle="#fff";ctx.drawImage(g.canvas,0,0);
  if(vapor||liquid||crystal||electric||corona||wax) {
    const spacing=size*(wax?.28:vapor?.24:liquid?.21:crystal?.17:electric?.30:.24);
    for(let x=left,n=0;x<w-left;x+=spacing,n++) {
      const px=x+(shapeHash(n,18)-.5)*spacing*.4;
      const y=topAt(source,w,h,px);
      if(y>=h||y>baseline-size*.08)continue;
      const r=shapeHash(n,42),s=shapeHash(n,83),dir=shapeHash(n,5)>.5?1:-1;
      if(vapor) curl(ctx,px,y,size*(.065+.045*s),size*(.30+.54*r),dir);
      if(crystal) shard(ctx,px,y,size*(.032+.05*s),size*(.10+.32*r),dir*size*(.02+.08*s));
      if(electric) bolt(ctx,px,y,size*(.012+.018*s),size*(.17+.30*r),dir*size*(.05+.18*s));
      if(corona) {
        // Short tapered prominences grow from the contour like a stellar corona.
        coronaRay(ctx,px,y,size*(.012+.020*s),size*(.06+.18*r),dir*size*(.025+.075*s));
      }
      if(wax&&r>.20) {
        const by=bottomAt(source,w,h,px);
        if(by>=0)drip(ctx,px,by,size*(.038+.039*s),size*(.10+.32*r),size*(s-.5)*.026);
      }
      if(liquid) {
        // Broad, curling crests and short hanging drops: water is not a set
        // of pointed icicles. Adjacent crests merge into the moving edge.
        if(r>.30)curl(ctx,px,y,size*(.034+.026*s),size*(.055+.12*r),dir);
        const by=bottomAt(source,w,h,px);
        if(by>=0&&r>.53)drip(ctx,px,by,size*(.025+.028*s),size*(.045+.12*r),size*(s-.5)*.065);
      }
    }
  }
  // Fluid surfaces undulate, vapor curls, and brittle materials chip at the
  // edge. Hard materials retain their machined or cut outlines.
  const warped=deformMask(shape,(x,y)=>{
    const u=x/size,v=y/size;
    let dx=0,dy=0;
    if(liquid) {
      dx=(shapeNoise(u*3+v*1.3,v*4)-.5)*size*.045;
      dy=(Math.sin(u*14+v*3+shapeNoise(u*3,v*3)*3)*.014+
        (shapeNoise(u*7,v*6)-.5)*.026)*size;
    } else if(vapor||corona) {
      const air=clamp((baseline-g.ascent-y)/(size*.65));
      dx=(shapeNoise(u*4+v*1.5,v*3)-.5)*size*(.035+air*.13);
      dy=(shapeNoise(u*6+8,v*5)-.5)*size*(.035+air*.06);
    } else if(rough) {
      dx=((shapeNoise(u*12,v*12)-.5)*.075+(shapeNoise(u*39,v*39)-.5)*.030)*size;
      dy=((shapeNoise(u*13+9,v*13)-.5)*.075+(shapeNoise(u*37,v*37)-.5)*.030)*size;
    } else if(wax) {
      dx=(shapeNoise(u*4+v,v*3)-.5)*size*.034;
      dy=(shapeNoise(u*6,v*5)-.5)*size*.028;
    } else if(p==="wood") {
      dx=(shapeNoise(u*6,v*20)-.5)*size*.015;
      dy=(shapeNoise(u*25,v*5)-.5)*size*.014;
    } else if(crystal||electric) {
      dx=(shapeNoise(u*12,v*12)-.5)*size*.012;
      dy=(shapeNoise(u*13+4,v*13)-.5)*size*.012;
    }
    return [x+dx,y+dy];
  });
  return {...g,canvas:warped};
}
