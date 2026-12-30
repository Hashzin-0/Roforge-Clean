import { clamp, deformMask, glyphMask, insideDistance, pixelsOf, shapeHash, shapeNoise } from "./graphy-shape";
import type { FireRaster } from "./graphy-fire-renderer";

type Kind="water"|"wax"|"soap";
/** Two separable box passes smooth the distance field, not the silhouette.
 * This gives the film a continuous normal even at the glyph's medial axis. */
function soften(input:Float32Array,w:number,h:number,r:number) {
  let a=input.slice(),b=new Float32Array(a.length);
  for(let pass=0;pass<2;pass++){
    for(let y=0;y<h;y++){
      let sum=0;for(let k=-r;k<=r;k++)sum+=a[y*w+Math.max(0,Math.min(w-1,k))];
      for(let x=0;x<w;x++){
        b[y*w+x]=sum/(r*2+1);
        sum+=a[y*w+Math.min(w-1,x+r+1)]-a[y*w+Math.max(0,x-r)];
      }
    }
    [a,b]=[b,a];
    for(let x=0;x<w;x++){
      let sum=0;for(let k=-r;k<=r;k++)sum+=a[Math.max(0,Math.min(h-1,k))*w+x];
      for(let y=0;y<h;y++){
        b[y*w+x]=sum/(r*2+1);
        sum+=a[Math.min(h-1,y+r+1)*w+x]-a[Math.max(0,y-r)*w+x];
      }
    }
    [a,b]=[b,a];
  }
  return a;
}
function bottomAt(p:Uint8ClampedArray,w:number,h:number,x:number) {
  if(x<0||x>=w)return -1;
  for(let y=h-1;y>=0;y--)if(p[(y*w+Math.floor(x))*4+3]>160)return y;
  return -1;
}
function waxDrop(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,len:number,lean:number) {
  // Broad meniscus, narrow neck and rounded heavy drop, all one silhouette.
  ctx.beginPath();ctx.moveTo(x-r*1.8,y-r);
  ctx.bezierCurveTo(x-r*.60,y+len*.12,x+lean-r*.48,y+len*.53,x+lean-r*.91,y+len*.74);
  ctx.bezierCurveTo(x+lean-r*1.07,y+len*1.01,x+lean+r*1.03,y+len*1.06,x+lean+r*.92,y+len*.76);
  ctx.bezierCurveTo(x+lean+r*.48,y+len*.52,x+r*.58,y+len*.12,x+r*1.8,y-r);
  ctx.closePath();ctx.fill();
}
/** One continuous inflated film/liquid body per glyph. No circles or font
 * fill are composited behind the result. All lighting follows its surface. */
export function renderGraphyInflated(text:string,font:string,size=160,kind:Kind="soap"):FireRaster {
  const g=glyphMask(text,font,size,kind==="wax"?.28:.32,kind==="wax"?.62:.30,.38);
  const {width:w,height:h,baseline,left}=g;
  const base=g.canvas.getContext("2d");if(!base)throw new Error("Canvas indisponível.");
  base.font=font;base.textBaseline="alphabetic";base.lineJoin="round";
  base.strokeStyle="#fff";base.lineWidth=size*(kind==="soap"?.047:.030);
  base.strokeText(text||"Texto",left,baseline);
  const mask=document.createElement("canvas");mask.width=w;mask.height=h;
  const mc=mask.getContext("2d");if(!mc)throw new Error("Canvas indisponível.");
  mc.fillStyle="#fff";mc.drawImage(g.canvas,0,0);
  const original=pixelsOf(g.canvas);
  if(kind==="wax"){
    // Irregular spacing/length keeps the wax from looking like a row of icicles.
    for(let x=left,n=0;x<w-left;x+=size*(.15+shapeHash(n++,6)*.23)){
      const px=x+(shapeHash(n,12)-.5)*size*.035,y=bottomAt(original,w,h,px);
      if(y<0||shapeHash(n,27)<.28)continue;
      const r=size*(.021+.035*shapeHash(n,31));
      waxDrop(mc,px,y,r,size*(.09+.35*shapeHash(n,42)),size*(shapeHash(n,56)-.5)*.045);
    }
  }
  const shaped=deformMask(mask,(x,y)=>{
    const u=x/size,v=y/size;
    if(kind==="water"){
      // Long, smooth swells move the whole edge. No sharp frozen spikes.
      return [x+size*(.023*Math.sin(v*7+u*3)+.025*(shapeNoise(u*3,v*3)-.5)),
        y+size*(.026*Math.sin(u*10+v*3+Math.sin(u*3))+.020*(shapeNoise(u*5,v*4)-.5))];
    }
    if(kind==="wax")return [x+size*.018*(shapeNoise(u*5,v*3)-.5),
      y+size*.018*(shapeNoise(u*6+3,v*4)-.5)];
    return [x+size*.012*(shapeNoise(u*3,v*3)-.5),y+size*.012*(shapeNoise(u*4,v*4)-.5)];
  });
  const alpha=pixelsOf(shaped),dist=soften(insideDistance(alpha,w,h),w,h,Math.max(1,Math.round(size*.013)));
  const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Canvas indisponível.");
  const im=ctx.createImageData(w,h),out=im.data;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=y*w+x,a=alpha[i*4+3];if(!a)continue;
    const d=dist[i],u=x/size,v=y/size,round=Math.max(1,size*.080);
    const slope=Math.cos(Math.PI*.5*clamp(d/round))*1.35;
    let nx=(dist[i-1]-dist[i+1])*.5*slope,ny=(dist[i-w]-dist[i+w])*.5*slope;
    if(kind==="water"){
      nx+=.19*Math.sin(u*13+v*7+Math.sin(v*5)*2);
      ny+=.25*Math.cos(v*15-u*6+Math.sin(u*5)*2);
    } else if(kind==="soap"){
      nx+=.13*Math.sin(u*3+v*2);ny+=.18*Math.cos(v*4-u*2);
    }
    const norm=Math.sqrt(1+nx*nx+ny*ny);nx/=norm;ny/=norm;
    const nz=1/norm,fr=Math.pow(1-nz,2.1),k=i*4;
    if(kind==="soap"){
      // Smooth thin-film interference across the entire letter.
      const thick=245+92*Math.sin(u*3.5+v*5+Math.sin(u*4)*.8)+
        36*Math.sin(v*9-u*3)+45*(1-nz);
      const gx=(dist[i-1]-dist[i+1])*.5,gy=(dist[i-w]-dist[i+w])*.5;
      const rimLight=Math.exp(-Math.pow((d-size*.014)/Math.max(1,size*.009),2))*clamp(.62-gx*.30-gy*.43);
      const glint=clamp(Math.exp(-((nx+.38)**2/.035+(ny+.52)**2/.065))*.90+
        Math.exp(-Math.pow((ny+.55+nx*.24)/.085,2))*clamp(-nx+.18)*.32+rimLight*.92);
      for(let c=0;c<3;c++){
        const wave=[650,530,450][c];
        const ir=.5+.5*Math.cos(4*Math.PI*1.33*thick*nz/wave+Math.PI);
        out[k+c]=Math.round(255*clamp((.35+.65*ir)*(1-glint)+glint));
      }
      out[k+3]=Math.round(a*clamp(.44+fr*.50+glint*.75));
    } else if(kind==="water"){
      const reflected=ny*.82+nx*.26+.28*Math.sin(u*10+v*6+Math.sin(u*3-v*2)*2);
      const stripe=Math.exp(-Math.pow((reflected+.28)/.070,2));
      const ripple=Math.sin(u*19-v*11+Math.sin(v*5)*2.1);
      const caustic=Math.exp(-Math.pow((ripple+.34)/.18,2))*.22;
      const rim=Math.exp(-Math.pow((d-size*.012)/(size*.008),2));
      const glint=clamp(stripe*.73+rim*.43+caustic);
      const l=clamp(.44+ny*.29-nx*.08+reflected*.20);
      out[k]=Math.round(clamp(6+52*l+196*glint,0,255));
      out[k+1]=Math.round(clamp(70+139*l+91*glint,0,255));
      out[k+2]=Math.round(clamp(128+104*l+56*glint,0,255));
      out[k+3]=Math.round(a*clamp(.60+fr*.29+glint*.32));
    } else {
      // Broad subsurface scattering and soft reflections in warm wax.
      const lit=clamp(.60-ny*.35-nx*.24),spec=Math.exp(-((nx+.32)**2/.07+(ny+.46)**2/.11));
      const rim=clamp(1-d/(size*.035)),warm=clamp(lit-rim*.10);
      const pool=.5+.5*Math.sin(u*5+v*3+Math.sin(v*4));
      out[k]=Math.round(clamp(169+77*warm+spec*15+pool*7,0,255));
      out[k+1]=Math.round(clamp(86+137*warm+spec*29+pool*9,0,255));
      out[k+2]=Math.round(clamp(28+158*warm+spec*43+pool*10,0,255));
      out[k+3]=Math.round(a*clamp(.88+spec*.12-rim*.10));
    }
  }
  ctx.putImageData(im,0,0);
  return {canvas,baseline,left,fontAscent:g.fontAscent,fontDescent:g.fontDescent};
}
