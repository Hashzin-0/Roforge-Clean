import { sculptFlameGlyph } from "./graphy-flame-shape";
import { clamp, deformMask, glyphMask, insideDistance, pixelsOf, shapeHash, shapeNoise } from "./graphy-shape";
import type { FireRaster } from "./graphy-fire-renderer";
import type { FireVariant } from "./graphy-fire-presets";

const smooth=(v:number)=>{const t=clamp(v);return t*t*(3-2*t);};
function tint(canvas:HTMLCanvasElement,color:string) {
  const c=document.createElement("canvas");c.width=canvas.width;c.height=canvas.height;
  const ctx=c.getContext("2d");if(!ctx)throw new Error("Canvas indisponível.");
  ctx.drawImage(canvas,0,0);ctx.globalCompositeOperation="source-in";
  ctx.fillStyle=color;ctx.fillRect(0,0,c.width,c.height);return c;
}
function crest(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,lean:number) {
  // Hooked flame: the return folds back underneath the tip, leaving a
  // concave shoulder. Mirroring the path changes its gesture, not just scale.
  ctx.save();ctx.translate(x,y);ctx.scale(lean<0?-1:1,1);
  const l=Math.abs(lean);
  ctx.beginPath();ctx.moveTo(-w*.64,h*.34);
  ctx.bezierCurveTo(-w*.87,-h*.02,-w*.18+l,-h*.35,l,-h);
  ctx.bezierCurveTo(w*.24+l,-h*.70,-w*.06,-h*.46,w*.23,-h*.32);
  ctx.bezierCurveTo(w*.39,-h*.23,w*.54,-h*.38,w*.57,-h*.52);
  ctx.bezierCurveTo(w*.78,-h*.14,w*.52,h*.02,w*.60,h*.34);
  ctx.closePath();ctx.fill();ctx.restore();
}
/** Poster ink: reshape each character with broad concave flame crests, then
 * follow the resulting contour with a red bevel and a fine golden inlay. */
function graphic(text:string,font:string,size:number):FireRaster {
  const g=glyphMask(text,font,size,.74,.31,.40),{width:w,height:h,baseline,left}=g;
  const shape=document.createElement("canvas");shape.width=w;shape.height=h;
  const ctx=shape.getContext("2d");if(!ctx)throw new Error("Canvas indisponível.");
  ctx.fillStyle="#fff";ctx.font=font;ctx.textBaseline="alphabetic";ctx.lineJoin="round";
  ctx.strokeStyle="#fff";ctx.lineWidth=size*.055;
  let prefix="";
  const letters:Array<{x:number;w:number;top:number;index:number}>=[];
  Array.from(text||"Texto").forEach((ch,i)=>{
    const before=ctx.measureText(prefix).width;prefix+=ch;
    if(/\s/u.test(ch))return;
    const m=ctx.measureText(ch),gw=Math.max(size*.13,m.width),x=left+before;
    const dy=(shapeHash(i,36)-.5)*size*.045,rot=(shapeHash(i,48)-.5)*.075;
    ctx.save();ctx.translate(x+gw*.5,baseline+dy);ctx.rotate(rot);
    ctx.strokeText(ch,-gw*.5,0);ctx.fillText(ch,-gw*.5,0);ctx.restore();
    letters.push({x,w:gw,top:baseline-(m.actualBoundingBoxAscent||g.ascent)+dy,index:i});
  });
  const basePixels=pixelsOf(shape);
  const topOf=(x:number, fallback:number)=>{
    const px=Math.max(0,Math.min(w-1,Math.round(x)));
    for(let y=0;y<baseline;y++)if(basePixels[(y*w+px)*4+3]>150)return y;
    return fallback;
  };
  for(const {x,w:gw,top,index:i} of letters){
    // Uneven, separated plumes follow actual strokes. A narrower root leaves
    // the counters and the gaps between letters open.
    const side=shapeHash(i,19)>.5?1:-1;
    const px=x+gw*(.37+.25*shapeHash(i,4)),py=topOf(px,top);
    crest(ctx,px,py+size*.025,gw*(.36+.13*shapeHash(i,17)),
      size*(.30+.26*shapeHash(i,7)),side*gw*.13);
    const sx=x+gw*(side>0?.12:.88),sy=topOf(sx,top);
    crest(ctx,sx,sy+size*.035,gw*.18,size*(.13+.17*shapeHash(i,13)),-side*gw*.055);
    if(shapeHash(i,24)>.38){
      const tx=x+gw*(side>0?.88:.12),ty=topOf(tx,top);
      crest(ctx,tx,ty+size*.032,gw*.16,size*(.10+.16*shapeHash(i,27)),side*gw*.05);
    }
    // Tapered lower flicks are short and vary by letter.
    if(i%3!==1){
      const bx=x+gw*(.17+.45*shapeHash(i,33)),by=baseline;
      ctx.beginPath();ctx.moveTo(bx-gw*.09,by-size*.055);
      ctx.bezierCurveTo(bx-gw*.07,by+size*.02,bx+gw*.05,by+size*.025,bx+gw*.07,by+size*.077);
      ctx.bezierCurveTo(bx+gw*.10,by+size*.01,bx+gw*.16,by-size*.02,bx+gw*.19,by-size*.055);
      ctx.closePath();ctx.fill();
    }
  }
  // A few little detached droplets are part of the ink silhouette in the
  // illustrated reference. They share the same bevel and inlay.
  for(const {x,w:gw,top,index:i} of letters){
    if(i%3===1||gw<size*.20)continue;
    const dx=x+gw*(.72+.12*shapeHash(i,91)),dy=top-size*(.19+.12*shapeHash(i,92));
    const r=size*(.017+.010*shapeHash(i,93));
    ctx.beginPath();ctx.moveTo(dx+r*.7,dy-r*1.8);
    ctx.bezierCurveTo(dx+r*.9,dy-r*.5,dx+r*1.2,dy+r*.55,dx,dy+r);
    ctx.bezierCurveTo(dx-r*1.25,dy+r*.8,dx-r*.7,dy-r*.5,dx+r*.7,dy-r*1.8);
    ctx.closePath();ctx.fill();
  }
  // Scoop small curved valleys out of alternate outer strokes. They turn
  // the sides into curling flames instead of leaving a font under a crown.
  ctx.save();ctx.globalCompositeOperation="destination-out";
  for(const {x,w:gw,top,index:i} of letters){
    const side=i%2?1:-1,edge=side<0?x:x+gw;
    const y=top+size*(.07+.07*shapeHash(i,63));
    const reach=gw*(.12+.08*shapeHash(i,74)),len=size*(.12+.10*shapeHash(i,81));
    ctx.beginPath();ctx.moveTo(edge+side*gw*.12,y-len*.25);
    ctx.bezierCurveTo(edge-side*reach*.18,y+len*.10,edge-side*reach*.95,y+len*.25,edge-side*reach,y+len*.66);
    ctx.bezierCurveTo(edge-side*reach*.56,y+len*.43,edge-side*reach*.10,y+len*.65,edge+side*gw*.12,y+len*1.12);
    ctx.closePath();ctx.fill();
  }
  ctx.restore();
  const warped=deformMask(shape,(x,y)=>{
    const u=x/size,v=y/size;
    // Bend the body as well as the crest: flame lettering has flowing
    // vertical strokes, not straight font stems below a decorative cap.
    return [x+size*(.030*Math.sin(v*7+u*2.8)+.018*Math.sin(v*11-u*4)),
      y+size*(.018*Math.sin(u*8+v*3)+.012*(shapeNoise(u*6+4,v*5)-.5))];
  });
  const alpha=pixelsOf(warped),d=insideDistance(alpha,w,h);
  const face=document.createElement("canvas");face.width=w;face.height=h;
  const fc=face.getContext("2d");if(!fc)throw new Error("Canvas indisponível.");
  const im=fc.createImageData(w,h),out=im.data;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=y*w+x,a=alpha[i*4+3];if(!a)continue;
    const edge=d[i],v=clamp((y-(baseline-g.ascent-size*.48))/(g.ascent+size*.48));
    const grain=(shapeHash(x,y)-.5)*4;
    let red=255-66*Math.pow(v,2),green=248-242*Math.pow(v,1.05),blue=3;
    // Inlaid yellow hairline set just inside a darker red lip.
    const rim=1-smooth(edge/(size*.025));
    red-=rim*67;green-=rim*28;
    const line=Math.exp(-Math.pow((edge-size*.023)/(Math.max(.8,size*.0050)),2));
    red+=(255-red)*line;green+=(235-green)*line;blue+=54*line;
    const k=i*4;out[k]=clamp(red+grain,0,255);out[k+1]=clamp(green+grain,0,255);
    out[k+2]=clamp(blue+grain,0,255);out[k+3]=a;
  }
  fc.putImageData(im,0,0);
  const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
  const outCtx=canvas.getContext("2d");if(!outCtx)throw new Error("Canvas indisponível.");
  const ink=tint(warped,"#690c05"),red=tint(warped,"#ca1608");
  const radius=Math.max(2,size*.057);
  outCtx.save();outCtx.shadowColor="rgba(50,0,0,.9)";outCtx.shadowBlur=size*.045;
  outCtx.shadowOffsetY=size*.035;
  for(let n=10;n>=1;n--)outCtx.drawImage(ink,size*.006*n/2,size*.010*n);
  outCtx.restore();
  for(let n=0;n<32;n++){
    const a=n*Math.PI/16;outCtx.drawImage(ink,Math.cos(a)*radius,Math.sin(a)*radius);
  }
  for(let n=0;n<24;n++){
    const a=n*Math.PI/12;outCtx.drawImage(red,Math.cos(a)*radius*.58,Math.sin(a)*radius*.58);
  }
  outCtx.drawImage(face,0,0);
  return {canvas,baseline,left,fontAscent:g.fontAscent,fontDescent:g.fontDescent};
}
function palette(t:number,variant:FireVariant):[number,number,number] {
  const warm:[[number,number,number],[number,number,number],[number,number,number],[number,number,number],[number,number,number]]=
    [[100,7,2],[240,35,3],[255,104,4],[255,203,25],[255,248,180]];
  const cold:[[number,number,number],[number,number,number],[number,number,number],[number,number,number],[number,number,number]]=
    [[8,19,104],[20,66,227],[20,153,255],[102,227,255],[227,254,255]];
  const stops=variant==="blue"?cold:warm,p=clamp(t)*4,j=Math.min(3,Math.floor(p)),f=p-j;
  return [0,1,2].map(k=>stops[j][k]+(stops[j+1][k]-stops[j][k])*f) as [number,number,number];
}
/** Buoyant heat is advected row by row through a coherent turbulent wind
 * field. The glyph is the heat source; no repeated flame icons are pasted. */
export function renderFireStudy(text:string,font:string,size:number,variant:FireVariant):FireRaster {
  if(variant==="illustrated")return graphic(text,font,size);
  const g=glyphMask(text,font,size,variant==="torch"?1.55:1.43,.27,.43);
  const {width:w,height:h,baseline,left}=g,ctx=g.canvas.getContext("2d");
  if(!ctx)throw new Error("Canvas indisponível.");
  ctx.font=font;ctx.textBaseline="alphabetic";ctx.lineJoin="round";ctx.strokeStyle="#fff";
  ctx.lineWidth=size*.055;ctx.strokeText(text||"Texto",left,baseline);
  const source=sculptFlameGlyph(g,size,variant==="torch"?1.05:1);
  const alpha=pixelsOf(source),dist=insideDistance(alpha,w,h),heat=new Float32Array(w*h);
  for(let y=h-2;y>=0;y--)for(let x=1;x<w-1;x++){
    const i=y*w+x,u=x/size,v=y/size;
    const large=shapeNoise(u*3.1+Math.sin(v*3.2)*.28,v*2.4);
    const eddy=shapeNoise(u*8.3+v*.8,v*5.1);
    const wind=(large-.5)*1.60+(eddy-.5)*.86+.16*Math.sin(u*18+v*11);
    const sx=clamp(x+wind,1,w-2),ix=Math.floor(sx),f=sx-ix,below=(y+1)*w+ix;
    const adv=heat[below]*(1-f)+heat[below+1]*f;
    const diff=(heat[below-1]+heat[below+1])*.5;
    const channel=shapeNoise(u*4.8+large*.65+Math.sin(v*3.1)*.24,v*1.75);
    const cooling=(variant==="torch"?.20:.34)+(variant==="torch"?2.6:3.4)*Math.pow(channel,3.1);
    const rise=Math.max(0,adv*.91+diff*.09-cooling/size);
    const ink=alpha[i*4+3]/255;
    heat[i]=Math.max(ink*(.97+.03*eddy),rise);
  }
  const face=document.createElement("canvas");face.width=w;face.height=h;
  const fc=face.getContext("2d");if(!fc)throw new Error("Canvas indisponível.");
  const im=fc.createImageData(w,h),out=im.data;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=y*w+x,temperature=heat[i],ink=alpha[i*4+3]/255;if(temperature<.025&&!ink)continue;
    const u=x/size,v=y/size,flow=shapeNoise(u*4+v*.5,v*3);
    const filament=shapeNoise(u*19+flow*3.4,v*3.8)*.60+
      shapeNoise(u*42+flow*5.2,v*8.5)*.27+shapeNoise(u*83+flow*6,v*17)*.13;
    const t=clamp(temperature*(.82+.28*filament));
    let [r,green,b]=palette(t,variant);
    let opacity=smooth((t-.035)/.37)*(.46+.54*filament)*smooth(y/Math.max(2,size*.65));
    if(ink>0){
      const top=baseline-g.ascent,core=smooth(dist[i]/Math.max(1,size*.036));
      const lower=smooth((y-(top-size*.025))/(size*.18));
      const edge=Math.exp(-Math.pow((dist[i]-size*.010)/(size*.012),2));
      const flameHeat=clamp(.23+.32*(1-clamp((top-y)/(size*.95)))+.28*edge+.10*filament);
      [r,green,b]=palette(flameHeat,variant);
      const white=core*lower;
      if(variant==="blue"){r+=(231-r)*white;green+=(255-green)*white;b+=(255-b)*white;}
      else if(variant==="neon"){green+=(224-green)*white;b+=(121-b)*white;}
      else {green+=(251-green)*white;b+=(226-b)*white;}
      opacity=Math.max(opacity,ink);
    }
    const grain=(shapeHash(x,y)-.5)*5,k=i*4;
    out[k]=clamp(r+grain,0,255);out[k+1]=clamp(green+grain,0,255);
    out[k+2]=clamp(b+grain,0,255);out[k+3]=Math.round(255*clamp(opacity));
  }
  fc.putImageData(im,0,0);
  const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
  const outCtx=canvas.getContext("2d");if(!outCtx)throw new Error("Canvas indisponível.");
  // A coloured halo radiates from the actual plume, never from a rectangle.
  const halo=tint(face,variant==="blue"?"#126dff":"#ff3100");
  outCtx.save();outCtx.globalAlpha=.66;outCtx.filter=`blur(${size*.085}px)`;outCtx.drawImage(halo,0,0);outCtx.restore();
  outCtx.save();outCtx.globalAlpha=.85;outCtx.filter=`blur(${size*.055}px)`;outCtx.drawImage(face,0,0);outCtx.restore();
  outCtx.save();outCtx.globalAlpha=.70;outCtx.filter=`blur(${Math.max(1,size*.015)}px)`;outCtx.drawImage(face,0,0);outCtx.restore();
  const hotLip=tint(source,variant==="blue"?"#8bf0ff":variant==="neon"?"#ffab42":"#ffcf32");
  const lip=Math.max(.7,size*.008);
  for(let n=0;n<12;n++){
    const angle=n*Math.PI/6;outCtx.drawImage(hotLip,Math.cos(angle)*lip,Math.sin(angle)*lip);
  }
  outCtx.drawImage(face,0,0);
  for(let n=0;n<Math.ceil(w/size*18);n++){
    const x=Math.floor(shapeHash(n,24)*w),y=Math.floor(shapeHash(n,45)*(baseline-g.ascent*.35));
    if(y<2||heat[y*w+x]<.07||heat[y*w+x]>.65)continue;
    outCtx.save();outCtx.translate(x,y);outCtx.rotate((shapeHash(n,11)-.5)*.7);
    outCtx.fillStyle=variant==="blue"?"#8de9ff":"#ffbf57";
    outCtx.shadowColor=variant==="blue"?"#187eff":"#ff4100";outCtx.shadowBlur=size*.018;
    outCtx.beginPath();outCtx.ellipse(0,0,size*.0035,size*.009,0,0,Math.PI*2);outCtx.fill();outCtx.restore();
  }
  return {canvas,baseline,left,fontAscent:g.fontAscent,fontDescent:g.fontDescent};
}
