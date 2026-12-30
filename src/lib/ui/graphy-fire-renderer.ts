import { renderFireStudy } from "./graphy-flame-study";
import type { FireVariant } from "./graphy-fire-presets";
import { clamp, deformMask, glyphMask, insideDistance, pixelsOf, shapeHash, shapeNoise, topAt } from "./graphy-shape";

export type FireRaster = {
  canvas:HTMLCanvasElement; baseline:number; left:number; fontAscent:number; fontDescent:number;
};

// Each tongue has a curved, narrowing spine. Its root penetrates the actual
// glyph, so the silhouette is one continuous flame rather than an overlay.
function tongue(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,lean:number) {
  ctx.beginPath();ctx.moveTo(x-w,y+h*.20);
  ctx.bezierCurveTo(x-w*1.25,y-h*.12,x+lean*.08-w*.8,y-h*.28,x+lean*.42-w*.22,y-h*.48);
  ctx.bezierCurveTo(x+lean*.85+w*.16,y-h*.65,x+lean-w*.42,y-h*.79,x+lean,y-h);
  ctx.bezierCurveTo(x+lean+w*.32,y-h*.79,x+lean*.67+w*.90,y-h*.64,x+lean*.43+w*.56,y-h*.40);
  ctx.bezierCurveTo(x+lean*.20+w*.50,y-h*.18,x+w*1.22,y-h*.02,x+w,y+h*.20);
  ctx.closePath();ctx.fill();
}

export function renderGraphyFire(text:string,font:string,size=160,variant:FireVariant="realistic"):FireRaster {
  if(["realistic","illustrated","neon","torch","blue"].includes(variant))
    return renderFireStudy(text,font,size,variant);
  const short=variant==="lava"||variant==="volcano"||variant==="embers";
  const g=glyphMask(text,font,size,short?.75:variant==="torch"?1.28:1.12,variant==="lava"?.52:.27,.38);
  // Melted rims thicken the original outline very slightly, without replacing
  // the chosen typeface with a different font.
  const gc=g.canvas.getContext("2d");
  if(gc&&variant!=="illustrated"){
    gc.font=font;gc.textBaseline="alphabetic";gc.lineJoin="round";
    gc.strokeStyle="#fff";gc.lineWidth=size*.026;gc.strokeText(text||"Texto",g.left,g.baseline);
  }
  const {width:w,height:h,baseline,left}=g;
  const glyph=pixelsOf(g.canvas);
  const shape=document.createElement("canvas");shape.width=w;shape.height=h;
  const sc=shape.getContext("2d");if(!sc)throw new Error("Canvas indisponível.");
  sc.fillStyle="#fff";sc.drawImage(g.canvas,0,0);
  // Root sampling is based on the real upper contour, including holes and
  // different letter heights. Jitter avoids a repeated sawtooth pattern.
  const step=size*(variant==="illustrated"?.16:.155);
  for(let x=left-size*.025,n=0;x<w-left+size*.10;x+=step,n++) {
    const px=x+(shapeHash(n,31)-.5)*step*.55;
    const y=topAt(glyph,w,h,px);
    if(y>=h||y>baseline-size*.09)continue;
    const rnd=shapeHash(n,73),r2=shapeHash(n,19);
    const height=size*(variant==="torch"?.40+.72*Math.pow(rnd,.8):variant==="lava"?.06+.18*rnd:
      short?.12+.30*rnd:.28+.60*Math.pow(rnd,.72));
    const width=size*(variant==="torch"?.058+.047*r2:.082+.069*r2)*(variant==="illustrated"?1.05:1);
    const lean=size*((shapeHash(n,57)-.33)*.47);
    tongue(sc,px,y,width,height,lean);
    if(r2>.65) tongue(sc,px-width*.38,y-height*.13,width*.40,height*.51,lean-width*.75);
  }
  if(variant==="lava") {
    // Viscous molten drops hang from the lower edge of the lettering.
    for(let x=left,n=0;x<w-left;x+=size*.30,n++){
      const px=Math.floor(x);let y=h-1;
      while(y>baseline-g.ascent&&glyph[(y*w+px)*4+3]<160)y--;
      if(y<=baseline-g.ascent)continue;
      const r=size*(.025+.025*shapeHash(n,11)),len=size*(.06+.20*shapeHash(n,31));
      sc.beginPath();sc.moveTo(px-r,y-len*.1);
      sc.bezierCurveTo(px-r*.35,y+len*.42,px-r*.8,y+len,px,y+len);
      sc.bezierCurveTo(px+r*.9,y+len,px+r*.3,y+len*.35,px+r,y-len*.1);
      sc.closePath();sc.fill();
    }
  }
  // Flow changes the contour itself. Low-amplitude displacement on the body
  // preserves readability; free flame tips bend much more strongly.
  const warped=deformMask(shape,(x,y)=>{
    const u=x/size,v=y/size,air=clamp((baseline-size*.65-y)/(size*.62));
    const strength=variant==="illustrated"?.55:1;
    const dx=(shapeNoise(u*4+v*.8,v*3.7)-.5)*size*(.018+.100*air)*strength;
    const dy=(shapeNoise(u*7+9,v*6)-.5)*size*(.014+.025*air)*strength;
    return [x+dx,y+dy];
  });
  const alpha=pixelsOf(warped),dist=insideDistance(alpha,w,h);
  const face=document.createElement("canvas");face.width=w;face.height=h;
  const fc=face.getContext("2d");if(!fc)throw new Error("Canvas indisponível.");
  const im=fc.createImageData(w,h),out=im.data;
  for(let y=1;y<h-1;y++) for(let x=1;x<w-1;x++){
    const i=y*w+x,a=alpha[i*4+3];if(!a)continue;
    const d=dist[i],u=x/size,v=y/size;
    const flow=shapeNoise(u*5+v*.8,v*3)*2-1;
    const filament=shapeNoise(u*18+flow*2.8,v*3.4)*.58+shapeNoise(u*43+flow*4.5,v*8.1)*.42;
    const core=clamp(d/(size*.075)),body=clamp((y-(baseline-g.ascent))/(g.ascent*.48));
    const air=clamp((baseline-g.ascent-y)/(size*.65));
    // Thin, rising turbulent filaments and a white-hot lower core. The edge
    // fades in the plume, but remains crisp in the illustrated variant.
    let heat=clamp(.14+core*.63+body*.23+(filament-.5)*(.46-.29*body));
    if(variant==="lava"||variant==="volcano") {
      const crack=Math.abs(shapeNoise(u*17+flow,v*17)-.5);
      heat=variant==="lava"?(crack<.065?1:clamp(.38+heat*.52)):(crack<.048?1:clamp(heat*.66));
    }
    if(variant==="illustrated") heat=clamp(.24+core*.40+clamp((baseline-y)/size)*.36);
    let r=255,green=20+235*Math.pow(heat,.84),b=205*Math.pow(heat,7);
    if(variant==="blue"){r=14+220*Math.pow(heat,3);green=50+205*heat;b=255;}
    if(variant==="embers"||variant==="lava"||variant==="volcano") {
      r=55+200*heat;green=8+220*Math.pow(heat,2.1);b=42*Math.pow(heat,6);
    }
    if(variant==="neon"){r=255;green=35+215*heat;b=20+130*Math.pow(heat,5);}
    if(variant==="torch") {
      green=55+200*Math.pow(heat,.70);b=235*Math.pow(heat,4);
      const base=clamp((y-(baseline-g.ascent*.16))/(g.ascent*.16))*.72;
      r+=(35-r)*base;green+=(135-green)*base;b+=(255-b)*base;
    }
    const natural=variant==="realistic"||variant==="torch"||variant==="blue";
    if(natural) {
      const white=clamp((d/size-.012)/.042)*clamp((y-(baseline-g.ascent*.94))/(g.ascent*.34));
      if(variant==="blue"){r+=(230-r)*white;green+=(255-green)*white;}
      else if(variant!=="torch"){green+=(250-green)*white;b+=(221-b)*white;}
    }
    const grain=(shapeHash(x,y)-.5)*(variant==="illustrated"?0:9);
    const opacity=natural?clamp(d/(size*(.004+air*.016)))*clamp(1-air*(1-filament)*.72):1;
    const k=i*4;out[k]=clamp(r+grain,0,255);out[k+1]=clamp(green+grain,0,255);
    out[k+2]=clamp(b+grain,0,255);out[k+3]=Math.round(a*opacity);
  }
  fc.putImageData(im,0,0);
  const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Canvas indisponível.");
  if(variant==="illustrated"){
    // Ink is outside the same flame contour, not a rectangular layer.
    ctx.save();ctx.shadowColor="#651408";ctx.shadowBlur=size*.027;
    for(let n=0;n<16;n++){
      const a=n*Math.PI/8;
      const tint=document.createElement("canvas");tint.width=w;tint.height=h;
      const tc=tint.getContext("2d");if(!tc)throw new Error("Canvas indisponível.");
      tc.drawImage(warped,0,0);tc.globalCompositeOperation="source-in";tc.fillStyle="#8a180a";tc.fillRect(0,0,w,h);
      ctx.drawImage(tint,Math.cos(a)*size*.018,Math.sin(a)*size*.018);
    }
    ctx.restore();
  } else {
    ctx.save();ctx.globalAlpha=.55;ctx.filter=`blur(${Math.max(2,size*.075)}px)`;
    ctx.drawImage(face,0,0);ctx.restore();
    ctx.save();ctx.globalAlpha=.72;ctx.filter=`blur(${Math.max(1,size*.022)}px)`;
    ctx.drawImage(face,0,0);ctx.restore();
  }
  ctx.drawImage(face,0,0);
  if(variant!=="illustrated") {
    for(let n=0;n<Math.ceil(w/size*13);n++){
      const x=shapeHash(n,21)*w,top=topAt(alpha,w,h,x);
      if(top>=h)continue;
      const y=top-size*(.015+shapeHash(n,42)*.10);if(y<2)continue;
      ctx.save();ctx.translate(x,y);ctx.rotate((shapeHash(n,91)-.5)*.7);
      ctx.fillStyle=variant==="blue"?"#a9f5ff":"#ffd46b";
      ctx.shadowColor=variant==="blue"?"#168dff":"#ff5b10";ctx.shadowBlur=size*.028;
      ctx.beginPath();ctx.ellipse(0,0,size*.004,size*(.006+shapeHash(n,12)*.009),0,0,Math.PI*2);ctx.fill();ctx.restore();
    }
  }
  return {canvas,baseline,left,fontAscent:g.fontAscent,fontDescent:g.fontDescent};
}
