import { clamp, deformMask, glyphMask, insideDistance, pixelsOf, shapeHash, shapeNoise, topAt } from "./graphy-shape";
import { waterDropShape } from "./graphy-water-drop-shape";
import type { FireRaster } from "./graphy-fire-renderer";

type Kind="water"|"wave"|"splash"|"drop"|"wax"|"soap";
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
  // Thick meniscus with a viscous neck and a round weighted bead.
  ctx.beginPath();ctx.moveTo(x-r*2.8,y-r*1.4);
  ctx.bezierCurveTo(x-r*.55,y+len*.06,x+lean-r*.42,y+len*.42,x+lean-r*.78,y+len*.68);
  ctx.bezierCurveTo(x+lean-r*1.20,y+len*.99,x+lean+r*1.18,y+len*1.05,x+lean+r*.84,y+len*.72);
  ctx.bezierCurveTo(x+lean+r*.40,y+len*.46,x+r*.65,y+len*.09,x+r*2.8,y-r*1.4);
  ctx.closePath();ctx.fill();
}
function splashArc(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,len:number,dir:number) {
  ctx.save();ctx.translate(x,y);ctx.scale(dir,1);
  ctx.beginPath();ctx.moveTo(-r*1.7,r);
  ctx.bezierCurveTo(-r*.4,-len*.44,len*.12,-len*.95,len*.78,-len);
  ctx.bezierCurveTo(len*.99,-len*1.03,len*.99,-len*.83,len*.77,-len*.82);
  ctx.bezierCurveTo(len*.40,-len*.72,r*.90,-len*.20,r*1.7,r);
  ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.ellipse(len*1.11,-len*1.10,r*.57,r*.88,.5,0,Math.PI*2);ctx.fill();
  ctx.restore();
}
/** Threshold a gently blurred union to round the joins of molten wax. */
function meltUnion(source:HTMLCanvasElement,size:number) {
  const c=document.createElement("canvas");c.width=source.width;c.height=source.height;
  const ctx=c.getContext("2d",{willReadFrequently:true});if(!ctx)throw new Error("Canvas indisponível.");
  ctx.filter=`blur(${Math.max(1,size*.019)}px)`;ctx.drawImage(source,0,0);ctx.filter="none";
  const im=ctx.getImageData(0,0,c.width,c.height),p=im.data;
  for(let i=0;i<p.length;i+=4){
    const t=clamp((p[i+3]/255-.35)/.26);
    p[i]=p[i+1]=p[i+2]=255;p[i+3]=Math.round(255*t*t*(3-2*t));
  }
  ctx.putImageData(im,0,0);return c;
}
/** Raised, irregular runs on the face of each wax letter. This is a
 * height field used for lighting, not a painted highlight or a decal. */
function waxRelief(text:string,font:string,g:ReturnType<typeof glyphMask>,size:number) {
  const {width:w,height:h,left}=g,src=pixelsOf(g.canvas);
  const raw=document.createElement("canvas");raw.width=w;raw.height=h;
  const ctx=raw.getContext("2d");if(!ctx)throw new Error("Canvas indisponível.");
  ctx.font=font;ctx.lineCap="round";ctx.strokeStyle="#fff";ctx.fillStyle="#fff";
  let prefix="";
  Array.from(text||"Texto").forEach((ch,n)=>{
    const x=left+ctx.measureText(prefix).width;prefix+=ch;
    if(/\s/u.test(ch))return;
    const cw=ctx.measureText(ch).width;
    let bestX=-1,bestTop=0,bestRun=0;
    for(const f of [.16,.29,.43,.58,.73,.86]){
      const px=Math.round(x+cw*f);if(px<1||px>=w-1)continue;
      const top=topAt(src,w,h,px);let run=0;
      while(top+run<h-1&&src[((top+run)*w+px)*4+3]>130)run++;
      if(run>bestRun){bestX=px;bestTop=top;bestRun=run;}
    }
    if(bestX<0||bestRun<size*.11)return;
    const len=bestRun*(.40+.49*shapeHash(n,19)),bend=size*(shapeHash(n,44)-.5)*.08;
    ctx.lineWidth=size*(.024+.030*shapeHash(n,7));
    ctx.beginPath();ctx.moveTo(bestX,bestTop+size*.008);
    ctx.bezierCurveTo(bestX+bend,bestTop+len*.27,bestX-bend*.3,bestTop+len*.68,bestX+bend*.34,bestTop+len);
    ctx.stroke();ctx.beginPath();
    ctx.ellipse(bestX+bend*.34,bestTop+len,size*(.018+.015*shapeHash(n,29)),size*.032,0,0,Math.PI*2);ctx.fill();
  });
  const blurred=document.createElement("canvas");blurred.width=w;blurred.height=h;
  const bc=blurred.getContext("2d",{willReadFrequently:true});if(!bc)throw new Error("Canvas indisponível.");
  bc.filter=`blur(${Math.max(1,size*.014)}px)`;bc.drawImage(raw,0,0);
  return pixelsOf(blurred);
}
/** One continuous inflated film/liquid body per glyph. No circles or font
 * fill are composited behind the result. All lighting follows its surface. */
export function renderGraphyInflated(text:string,font:string,size=160,kind:Kind="soap"):FireRaster {
  const g=glyphMask(text,font,size,kind==="wax"?.28:kind==="splash"?.72:.42,
    kind==="wax"?.62:.32,.42);
  const {width:w,height:h,baseline,left}=g;
  const base=g.canvas.getContext("2d");if(!base)throw new Error("Canvas indisponível.");
  base.font=font;base.textBaseline="alphabetic";base.lineJoin="round";
  base.strokeStyle="#fff";base.lineWidth=size*(kind==="soap"?.047:kind==="wax"?.052:.030);
  base.strokeText(text||"Texto",left,baseline);
  const mask=document.createElement("canvas");mask.width=w;mask.height=h;
  const mc=mask.getContext("2d");if(!mc)throw new Error("Canvas indisponível.");
  mc.fillStyle="#fff";mc.drawImage(kind==="drop"?waterDropShape(g,text,font,size):g.canvas,0,0);
  const original=pixelsOf(g.canvas);
  if(kind==="wax"){
    // Anchor only at substantial lower strokes. Broad, short pools alternate
    // with occasional heavy drips rather than a uniform row of icicles.
    for(let x=left,n=0;x<w-left;x+=size*(.21+.30*shapeHash(n++,6))){
      const px=x+(shapeHash(n,12)-.5)*size*.055,y=bottomAt(original,w,h,px);
      if(y<0||shapeHash(n,27)<.18)continue;
      const r=size*(.040+.055*shapeHash(n,31));
      const len=size*(.07+.43*Math.pow(shapeHash(n,42),1.45));
      waxDrop(mc,px,y,r,len,size*(shapeHash(n,56)-.5)*.080);
    }
  }
  if(kind==="splash"){
    for(let x=left,n=0;x<w-left;x+=size*(.34+.30*shapeHash(n++,18))){
      const px=x+size*(shapeHash(n,9)-.5)*.04,py=topAt(original,w,h,px);
      if(py>=h||shapeHash(n,14)<.23)continue;
      splashArc(mc,px,py,size*(.030+.028*shapeHash(n,17)),
        size*(.19+.32*shapeHash(n,31)),n%2?1:-1);
    }
  }
  const union=kind==="wax"?meltUnion(mask,size):mask;
  const shaped=deformMask(union,(x,y)=>{
    const u=x/size,v=y/size;
    if(kind==="wave"){
      return [x+size*.042*Math.sin(v*5.4+u*3),
        y+size*(.115*Math.sin(u*5.8+v*1.6)+.032*Math.sin(u*10.5-v*2.2))];
    }
    if(kind==="water"||kind==="splash"||kind==="drop"){
      // Long, smooth swells move the whole edge. No sharp frozen spikes.
      return [x+size*(.023*Math.sin(v*7+u*3)+.025*(shapeNoise(u*3,v*3)-.5)),
        y+size*(.026*Math.sin(u*10+v*3+Math.sin(u*3))+.020*(shapeNoise(u*5,v*4)-.5))];
    }
    if(kind==="wax")return [x+size*(.033*(shapeNoise(u*5,v*3)-.5)+.015*Math.sin(v*7+u*2)),
      y+size*(.030*(shapeNoise(u*6+3,v*4)-.5)+.012*Math.sin(u*7+v*3))];
    return [x+size*.012*(shapeNoise(u*3,v*3)-.5),y+size*.012*(shapeNoise(u*4,v*4)-.5)];
  });
  const alpha=pixelsOf(shaped),dist=soften(insideDistance(alpha,w,h),w,h,Math.max(1,Math.round(size*(kind==="wax"?.030:.013))));
  const relief=kind==="wax"?waxRelief(text,font,g,size):undefined;
  const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Canvas indisponível.");
  const im=ctx.createImageData(w,h),out=im.data;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=y*w+x,a=alpha[i*4+3];if(!a)continue;
    const d=dist[i],u=x/size,v=y/size,round=Math.max(1,size*.080);
    const slope=Math.cos(Math.PI*.5*clamp(d/round))*1.35;
    let nx=(dist[i-1]-dist[i+1])*.5*slope,ny=(dist[i-w]-dist[i+w])*.5*slope;
    if(kind==="water"||kind==="wave"||kind==="splash"||kind==="drop"){
      nx+=.19*Math.sin(u*13+v*7+Math.sin(v*5)*2);
      ny+=.25*Math.cos(v*15-u*6+Math.sin(u*5)*2);
    } else if(kind==="wax"){
      nx+=.11*Math.sin(u*5.1+v*4.2);
      ny+=.14*Math.cos(u*4.6-v*3.2);
      if(relief){
        nx+=(relief[(i-1)*4+3]-relief[(i+1)*4+3])/255*size*.043;
        ny+=(relief[(i-w)*4+3]-relief[(i+w)*4+3])/255*size*.043;
      }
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
    } else if(kind==="drop"){
      // Dielectric water: broad sky reflection, curved softbox and
      // thickness-dependent blue transmission. No crosshatched caustic grid.
      const rx=2*nz*nx,ry=2*nz*ny,rz=2*nz*nz-1;
      const fresnel=.020+.980*Math.pow(1-nz,5);
      const sky=clamp(.53-ry*.33+rz*.10);
      const drift=shapeNoise(u*2.7+nx*.24,v*3.1+ny*.24);
      const refract=clamp(.40+.24*drift+.18*Math.sin(u*5.2+v*3.1+drift*2));
      const box=Math.exp(-Math.pow((ry+.47+rx*.17)/.105,2))*clamp(.62-rx*.30);
      const soft=Math.exp(-((rx+.45)**2/.21+(ry+.43)**2/.12));
      const rim=Math.exp(-Math.pow((d-size*.009)/Math.max(.8,size*.007),2));
      const glint=clamp(box*.70+soft*.48+rim*clamp(.38-ny*.22-nx*.12));
      const light=clamp(refract*.58+sky*.42);
      out[k]=Math.round(clamp(5+36*light+210*glint,0,255));
      out[k+1]=Math.round(clamp(62+139*light+92*glint+38*fresnel,0,255));
      out[k+2]=Math.round(clamp(126+101*light+58*glint+28*fresnel,0,255));
      out[k+3]=Math.round(a*clamp(.52+.34*fresnel+glint*.40));
    } else if(kind==="water"||kind==="wave"||kind==="splash"){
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
      // Warm subsurface scattering, broad softbox reflections and a soft
      // amber meniscus. Wax is matte and creamy rather than metallic gold.
      const diffuse=clamp(.66-ny*.43-nx*.35);
      const spec=Math.exp(-((nx+.34)**2/.11+(ny+.48)**2/.15));
      const rim=clamp(1-d/(size*.050)),scatter=clamp(.29+diffuse*.71-rim*.12);
      const depth=clamp(.5+ny*.32+nx*.15);
      out[k]=Math.round(clamp(190+63*scatter+spec*11+depth*4,0,255));
      out[k+1]=Math.round(clamp(127+109*scatter+spec*24+depth*6,0,255));
      out[k+2]=Math.round(clamp(63+128*scatter+spec*39+depth*8,0,255));
      out[k+3]=Math.round(a*clamp(.91+spec*.09-rim*.07));
    }
  }
  ctx.putImageData(im,0,0);
  return {canvas,baseline,left,fontAscent:g.fontAscent,fontDescent:g.fontDescent};
}
