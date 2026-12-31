import type { FireRaster } from "./graphy-fire-renderer";
import { glyphMask, deformMask, insideDistance, pixelsOf } from "./graphy-shape";
import { graphyParam, type GraphyVariantOptions } from "./graphy-variant-options";
import { variantRaster, clamp, smooth, shapeNoise, shapeHash, type VariantSlot, type VariantPixel } from "./graphy-variant-kernel";

type WaterKind="water"|"waterDrops"|"waterSplash"|"waterWave";
type FilmKind="soapLetter"|"soapBubble"|"soapFoam";
type Span={left:number;right:number;top:number;bottom:number;center:number;cy:number};
type Color=[number,number,number,number];
type WaterControls={flow:number;volume:number;tension:number;clarity:number;spread:number;detail:number};
type FilmControls={thickness:number;iridescence:number;tension:number;clarity:number;volume:number;detail:number};
type SmokeControls={density:number;flow:number;turbulence:number;spread:number;detail:number;volume:number};
const waterControls=(o?:GraphyVariantOptions):WaterControls=>({
  flow:graphyParam(o,"flow"),volume:graphyParam(o,"volume"),tension:graphyParam(o,"tension"),
  clarity:graphyParam(o,"clarity"),spread:graphyParam(o,"spread"),detail:graphyParam(o,"detail"),
});
const filmControls=(o?:GraphyVariantOptions):FilmControls=>({
  thickness:graphyParam(o,"thickness"),iridescence:graphyParam(o,"iridescence"),tension:graphyParam(o,"tension"),
  clarity:graphyParam(o,"clarity"),volume:graphyParam(o,"volume"),detail:graphyParam(o,"detail"),
});
const smokeControls=(o?:GraphyVariantOptions):SmokeControls=>({
  density:graphyParam(o,"density"),flow:graphyParam(o,"flow"),turbulence:graphyParam(o,"turbulence"),
  spread:graphyParam(o,"spread"),detail:graphyParam(o,"detail"),volume:graphyParam(o,"volume"),
});

const gauss=(n:number,w:number)=>Math.exp(-Math.pow(n/w,2));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const hashKind=(id:string)=>Array.from(id).reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619),2166136261)|0;
const filmId=(id:string):id is FilmKind=>id==="soapLetter"||id==="soapFoam"||id==="soapBubble";
const waterId=(id:string):id is WaterKind=>id==="water"||id==="waterDrops"||id==="waterSplash"||id==="waterWave";
function fbm(x:number,y:number,seed:number){
  return shapeNoise(x+seed,y)*.57+shapeNoise(x*2.09+seed+7,y*2.03-8)*.29+
    shapeNoise(x*4.12+seed+11,y*4.18+5)*.14;
}
function blank(w:number,h:number){
  const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});if(!ctx)throw new Error("Canvas indisponível.");
  return {canvas,ctx};
}
/** Promote actual raster support into a geometric mask. Sparse legacy soap
 * foam is coalesced by local density; original images are never overwritten. */
function maskFor(base:FireRaster,size:number,population:FilmKind|false){
  const {width:w,height:h}=base.canvas,{canvas,ctx}=blank(w,h);
  if(population&&population!=="soapLetter"){
    ctx.filter=`blur(${Math.max(.8,size*(population==="soapFoam"?.024:.032))}px)`;
  }
  ctx.drawImage(base.canvas,0,0);ctx.filter="none";
  const im=ctx.getImageData(0,0,w,h),p=im.data;
  for(let i=0;i<p.length;i+=4){
    const t=p[i+3]/255;
    const a=population&&population!=="soapLetter"?smooth((t-.045)/.24):
      smooth((t-.035)/(population?.44:.56));
    p[i]=p[i+1]=p[i+2]=255;p[i+3]=255*a;
  }
  ctx.putImageData(im,0,0);return canvas;
}
/** Separate columns at actual transparent space, instead of assigning fixed
 * letter widths. Each continuous region has independent motion/deformation. */
function spansOf(c:HTMLCanvasElement,size:number):Span[]{
  const w=c.width,h=c.height,p=pixelsOf(c),top=new Int32Array(w),bottom=new Int32Array(w);
  top.fill(h);bottom.fill(-1);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(p[(y*w+x)*4+3]>145){top[x]=Math.min(top[x],y);bottom[x]=y;}
  const spans:Span[]=[];let start=-1,last=-1,a=h,b=0;
  function flush(){if(start>=0){spans.push({left:start,right:last,top:a,bottom:b,center:(start+last)/2,cy:(a+b)/2});}start=-1;last=-1;a=h;b=0;}
  for(let x=0;x<w;x++){
    if(bottom[x]>=0){if(start<0)start=x;if(last>=0&&x-last>Math.max(2,size*.016)){flush();start=x;}
      last=x;a=Math.min(a,top[x]);b=Math.max(b,bottom[x]);}
  }
  flush();return spans;
}
function spanMap(spans:Span[],w:number){
  const lookup=new Array<Span|undefined>(w);let j=0;
  for(let x=0;x<w;x++){while(j+1<spans.length&&Math.abs(x-spans[j+1].center)<Math.abs(x-spans[j].center))j++;lookup[x]=spans[j];}
  return lookup;
}
function edgeAt(p:Uint8ClampedArray,w:number,h:number,x:number,bottom:boolean){
  x=Math.round(clamp(x,1,w-2));
  if(bottom){for(let y=h-2;y>0;y--)if(p[(y*w+x)*4+3]>145)return y;}
  else{for(let y=1;y<h-1;y++)if(p[(y*w+x)*4+3]>145)return y;}
  return -1;
}
function signed(c:HTMLCanvasElement){
  const src=pixelsOf(c),w=c.width,h=c.height,d=insideDistance(src,w,h),inv=src.slice();
  for(let i=3;i<inv.length;i+=4)inv[i]=255-inv[i];
  const outside=insideDistance(inv,w,h);
  for(let i=0;i<d.length;i++)if(d[i]===0)d[i]=-outside[i];
  return {src,d};
}
function remodel(c:HTMLCanvasElement,fn:(x:number,y:number,d:number,a:number)=>number){
  const {canvas,ctx}=blank(c.width,c.height),{src,d}=signed(c),im=ctx.createImageData(c.width,c.height);
  for(let y=1;y<c.height-1;y++)for(let x=1;x<c.width-1;x++){
    const i=y*c.width+x,k=i*4,a=clamp(fn(x,y,d[i],src[k+3]/255));
    if(a<.001)continue;im.data[k]=im.data[k+1]=im.data[k+2]=255;im.data[k+3]=255*a;
  }
  ctx.putImageData(im,0,0);return canvas;
}
function adjustVolume(c:HTMLCanvasElement,size:number,value:number){
  if(value===.5)return c;
  const shift=(value-.5)*size*.07;
  return remodel(c,(_x,_y,d,a)=>{
    const body=smooth((d+shift+1)/2);
    return shift>0?Math.max(body,a):Math.min(a,body)+a*(1-body)*.09;
  });
}
function roundUnion(c:HTMLCanvasElement,r:number){
  const {canvas,ctx}=blank(c.width,c.height);
  ctx.filter=`blur(${Math.max(.6,r)}px)`;ctx.drawImage(c,0,0);ctx.filter="none";
  const im=ctx.getImageData(0,0,c.width,c.height);
  for(let i=0;i<im.data.length;i+=4){
    const a=smooth((im.data[i+3]/255-.21)/.55);
    im.data[i]=im.data[i+1]=im.data[i+2]=255;im.data[i+3]=255*a;
  }
  ctx.putImageData(im,0,0);return canvas;
}
/** Reconstruct a liquid glyph from the original type outline instead of
 * warping an already pointed graphic. Local swelling, hydrostatic sag and
 * repeated low-pass silhouette smoothing approximate surface tension:
 * junctions weld, strokes close into rounded menisci and tips become bulbs.
 * This keeps closed counters as negative space and never stamps droplets. */
function fluidGlyphBase(text:string,font:string,size:number,kind:WaterKind,seed:number):FireRaster{
  const g=glyphMask(text,font,size,.43,.44,.42),ink=g.canvas.getContext("2d")!;
  ink.font=font;ink.textBaseline="alphabetic";ink.lineJoin="round";ink.lineCap="round";
  ink.strokeStyle="#fff";ink.lineWidth=size*(kind==="waterDrops"?.034:.024);
  ink.strokeText(text||"Texto",g.left,g.baseline);
  let c=g.canvas;
  const spans=spansOf(c,size),lookup=spanMap(spans,c.width),phase=seed*.15;
  const bulb=kind==="waterDrops"?1.25:.90;
  c=deformMask(c,(x,y)=>{
    const s=lookup[x];if(!s)return [x,y];
    const t=clamp((y-s.top)/Math.max(1,s.bottom-s.top));
    // A full rounded lens, not a pointy triangular letter: the lower
    // portion is heavier but the shoulder stays broad.
    const swelling=.94+bulb*.12*Math.sin(t*Math.PI*.85);
    const lean=size*.035*Math.sin(t*3.3+phase+shapeHash(Math.round(s.center),seed));
    const sy=s.top+(y-s.top)/(1+bulb*.035);
    return [s.center+(x-s.center-lean)/swelling,sy];
  });
  c=remodel(c,(x,y,d)=>{
    const s=lookup[x],v=s?clamp((y-s.top)/Math.max(1,s.bottom-s.top)):.5;
    const u=x/size,n=fbm(u*3.7,y/size*3.4,seed);
    // Asymmetrical rounded bulges along individual strokes. The bounded
    // radius preserves holes; lower bulges resemble weighted water drops.
    const grow=size*(.006+.018*n+.012*bulb*v+.013*gauss(v-.72,.21));
    return smooth((d+grow+1)/2.3);
  });
  c=roundUnion(c,size*(kind==="waterDrops"?.027:.022));
  return {canvas:c,baseline:g.baseline,left:g.left,fontAscent:g.fontAscent,fontDescent:g.fontDescent};
}
function rotatePoint(x:number,y:number,s:Span,size:number,strength:number,f:number):[number,number]{
  const cx=s.center,cy=s.cy,dx=x-cx,dy=y-cy,r=Math.hypot(dx,dy);
  // Local vortex retains the rest of each glyph, unlike rotating the whole font.
  const angle=strength*Math.exp(-r*r/(size*size*f*f)),c=Math.cos(angle),q=Math.sin(angle);
  return [cx+dx*c-dy*q,cy+dx*q+dy*c];
}

/** Continuous centrifugal sheet, drawn from a real edge anchor. Its two
 * Béziers close the same fluid sheet; there are no repeated picture stamps. */
function crest(ctx:CanvasRenderingContext2D,x:number,y:number,dx:number,r:number,len:number){
  ctx.save();ctx.translate(x,y);ctx.scale(dx,1);ctx.fillStyle="#fff";
  ctx.beginPath();ctx.moveTo(-r*1.2,r*.55);
  ctx.bezierCurveTo(-r*.22,-len*.58,len*.54,-len*1.02,len*.81,-len*.63);
  ctx.bezierCurveTo(len*.98,-len*.34,len*.64,-len*.13,len*.48,-len*.33);
  ctx.bezierCurveTo(len*.71,-len*.21,len*.74,-len*.75,len*.41,-len*.57);
  ctx.bezierCurveTo(len*.15,-len*.43,r*.6,-r*.3,r*1.28,r*.8);
  ctx.closePath();ctx.fill();ctx.restore();
}
function jetFan(ctx:CanvasRenderingContext2D,x:number,y:number,dir:number,r:number,len:number,seed:number){
  ctx.save();ctx.translate(x,y);ctx.scale(dir,1);ctx.fillStyle="#fff";
  ctx.beginPath();ctx.moveTo(-r,r);
  ctx.bezierCurveTo(-r*.34,-len*.39,len*.45,-len*.82,len*.96,-len*.86);
  ctx.bezierCurveTo(len*.83,-len*.70,len*.49,-len*.43,len*.35,-len*.30);
  ctx.bezierCurveTo(len*.76,-len*.50,len*.9,-len*.30,len*.36,-len*.15);
  ctx.bezierCurveTo(r*.8,-r*.6,r*.5,r*.40,r,r*.95);
  ctx.closePath();ctx.fill();
  // Only the physical jet tip pinches off; vary its dimensions and path.
  if(seed>.20){
    const rr=r*(.22+seed*.27);ctx.beginPath();
    ctx.ellipse(len*(1.06+seed*.08),-len*(.96+seed*.08),rr*1.65,rr*.59,-.46+seed*.15,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
}
function fallingRun(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,len:number,lean:number){
  ctx.fillStyle="#fff";ctx.beginPath();ctx.moveTo(x-r*1.7,y-r*.6);
  ctx.bezierCurveTo(x-r*.55,y+len*.18,x+lean-r*.35,y+len*.52,x+lean-r*.70,y+len*.76);
  ctx.bezierCurveTo(x+lean-r*1.0,y+len*1.12,x+lean+r*1.06,y+len*1.10,x+lean+r*.81,y+len*.70);
  ctx.bezierCurveTo(x+lean+r*.26,y+len*.46,x+r*.48,y+len*.10,x+r*1.45,y-r*.52);
  ctx.closePath();ctx.fill();
}
function addAnchoredForms(c:HTMLCanvasElement,size:number,slot:VariantSlot,seed:number,kind:WaterKind,control:WaterControls):HTMLCanvasElement{
  const ctx=c.getContext("2d");if(!ctx)return c;
  const p=pixelsOf(c),spans=spansOf(c,size);
  spans.forEach((s,k)=>{
    if(s.right-s.left<size*.08)return;
    const f=.30+shapeHash(k,seed)*.38,x=clamp(mix(s.left,s.right,f),size*.11,c.width-size*.11);
    const down=slot===6,edge=edgeAt(p,c.width,c.height,x,down);
    if(edge<0)return;
    const clearance=down?c.height-edge-2:edge-2;
    const room=Math.min(clearance*.86,size*(down?.30:slot===3?.34:.28)*(.40+control.spread*1.2));
    if(room<size*.045)return;
    const dir=shapeHash(k+1,seed)>.5?1:-1,r=size*(down?.046+.045*shapeHash(k,seed+23):.034+.042*shapeHash(k,seed+23))*(.68+.64*control.volume);
    if(slot===2)crest(ctx,x,edge+size*.021,dir,r,room);
    else if(slot===3)jetFan(ctx,x,edge+size*.035,dir,r,room,shapeHash(k,seed+11)*(1.24-.48*control.tension));
    else if(slot===6){
      fallingRun(ctx,x,edge-size*.024,r,room*.83,dir*size*.032);
      if(kind==="waterDrops"||shapeHash(k,seed+3)>.56){
        const x2=mix(s.left,s.right,.79),y2=edgeAt(p,c.width,c.height,x2,true);
        if(y2>0&&c.height-y2>size*.10)fallingRun(ctx,x2,y2-size*.019,r*.56,Math.min(size*.12,c.height-y2-3),-dir*r);
      }
    }
  });
  return c;
}

/** Six geometrically different liquid constructions rather than six uniform
 * shaders on the same glyph: thread, wave crest, jet breakup, perforated
 * sheet, local vortices and gravity-stretched bodies. */
function waterGeometry(base:FireRaster,kind:WaterKind,slot:VariantSlot,size:number,seed:number,control:WaterControls){
  let c=maskFor(base,size,false);
  const spans=spansOf(c,size),lookup=spanMap(spans,c.width);
  const strength=(kind==="waterWave"?1.13:kind==="waterSplash"?1.07:1)*(.45+control.flow*1.1);
  const flow=.35+control.flow*1.3;
  const phase=seed*.43,top=base.baseline-size*.72;
  switch(slot){
    case 1:
      c=roundUnion(c,size*(.012+.018*control.tension));
      c=remodel(c,(_x,_y,d,a)=>a*(.05+.95*smooth((d-size*.023)/Math.max(1,size*.020))));
      c=deformMask(c,(x,y)=>[x+size*.035*flow*Math.sin((y-top)/size*8+phase),y+size*.018*Math.sin(x/size*7)]);
      break;
    case 2:
      c=deformMask(c,(x,y)=>{
        const u=(x-base.left)/size,v=(y-top)/size;
        return [x+size*.053*flow*Math.cos(v*7+u*2),y+size*.135*strength*Math.sin(u*5.5+phase)+size*.033*Math.sin(u*11.2-v*3)];
      });
      c=addAnchoredForms(c,size,2,seed,kind,control);c=roundUnion(c,size*.017);break;
    case 3:
      c=deformMask(c,(x,y)=>{
        const u=x/size,v=(y-top)/size;
        return [x-size*flow*(.12*v+.05*Math.sin(v*7+phase)),y+size*.062*Math.sin(u*10-v*4+phase)];
      });
      // A narrow oblique neck separates at high strain. Keep most of each
      // glyph connected; the asymmetric tear exists only toward one shore.
      c=remodel(c,(x,y,d,a)=>{
        const s=lookup[x];if(!s||d<0)return a;
        const u=(x-s.left)/Math.max(1,s.right-s.left),v=(y-s.top)/Math.max(1,s.bottom-s.top);
        const notch=smooth((u-.58)*5)*gauss(v-.34-.45*u+.08*Math.sin(u*8+phase),.036);
        return a*(1-notch*(1.18-.46*control.tension));
      });
      c=addAnchoredForms(c,size,3,seed,kind,control);c=roundUnion(c,size*.013);break;
    case 4:
      c=remodel(c,(x,y,d)=>{
        const f=fbm(x/size*4.5,y/size*5,seed);
        const grow=size*(.014+.023*f)*(.5+control.spread),outer=smooth((d+grow+1)/2);
        const u=x/size,v=y/size,field=fbm(u*11.2+Math.sin(v*4),v*13,seed+17);
        // thin sheets perforate at local strain maxima, forming irregular
        // small rounded holes, not a grid of decorations.
        const hole=smooth((field-.69)*7)*smooth((d/size-.036)*20);
        return outer*(1-hole*(.64+.54*control.detail));
      });
      c=deformMask(c,(x,y)=>[x+size*.095*Math.sin((y-top)/size*3+phase),y+size*.045*Math.cos(x/size*3+phase)]);
      break;
    case 5:
      c=deformMask(c,(x,y)=>{
        const s=lookup[x];if(!s)return [x,y];
        return rotatePoint(x,y,s,size,(shapeHash(Math.round(s.center),seed)>.5?1:-1)*.79*flow,.49);
      });
      c=remodel(c,(x,y,d,a)=>{
        const s=lookup[x];if(!s||d<0)return a;
        const dx=(x-s.center)/size,dy=(y-s.cy)/size,r=Math.hypot(dx,dy),ang=Math.atan2(dy,dx);
        // The recirculation produces a narrow internal spiral separation.
        const spiral=gauss(Math.sin(ang-r*18+phase),.11)*smooth((d/size-.026)*13)*gauss(r-.19,.13);
        return a*(1-spiral*(.60+.48*control.detail));
      });break;
    case 6:
      c=deformMask(c,(x,y)=>{
        const s=lookup[x];if(!s)return [x,y];
        const v=clamp((y-s.top)/Math.max(1,s.bottom-s.top));
        const taper=.79+.27*Math.sin(v*Math.PI*.5);
        const sy=s.top+(y-s.top)/1.07;
        return [s.center+(x-s.center)/taper+.043*size*Math.sin(v*4+phase),sy];
      });
      c=addAnchoredForms(c,size,6,seed,kind,control);c=roundUnion(c,size*.021);break;
  }
  // These controls remain meaningful even for the comparatively calm lens
  // regimes: non-neutral flow advects the entire fluid body and non-neutral
  // spread changes local separation of its longitudinal laminae.
  if(control.flow!==.5||control.spread!==.5){
    const dFlow=control.flow-.5,dSpread=control.spread-.5;
    c=deformMask(c,(x,y)=>{
      const u=(x-base.left)/size,v=(y-top)/size,s=lookup[x];
      return [s?s.center+(x-s.center)/(1+dSpread*.24)+size*dFlow*.09*Math.sin(v*6+phase):x,
        y+size*dFlow*.07*Math.sin(u*6+v*2+phase)];
    });
  }
  // Smooth high-curvature stroke joints one last time. Jet and sheet edges
  // use smaller radii to retain fissures; droplets retain their volume.
  c=roundUnion(c,size*(slot===3?.010:slot===4?.013:slot===6?.025:.023));
  return {...base,canvas:adjustVolume(c,size,control.volume)};
}
function surfaceNormal(p:VariantPixel,size:number,radius:number,slope:number,extraX=0,extraY=0){
  const depth=p.d/Math.max(1,size*radius);
  const edgeSlope=slope*Math.cos(Math.PI*.5*clamp(depth))+.07;
  let nx=p.nx*edgeSlope+extraX,ny=p.ny*edgeSlope+extraY;
  const norm=Math.hypot(nx,ny,1);nx/=norm;ny/=norm;
  return {nx,ny,nz:1/norm,depth};
}
/** Schlick Fresnel of liquid water (IOR 1.333), with finite environmental
 * reflections and thickness attenuation. Isolated transparent rasters
 * approximate transmission; they never pretend to refract arbitrary DOM. */
function waterShade(p:VariantPixel,size:number,slot:VariantSlot,kind:WaterKind,seed:number,control:WaterControls):Color{
  const {u,v,a}=p,phase=seed*.28,w=kind==="waterWave",s=kind==="waterSplash";
  let sx=0,sy=0,rad=.065,slope=1.75,body=.71;
  let r=10,g=92,b=149,relief=0,opacity=1;
  switch(slot){
    case 1:{// cylindrical stream, sharp asymmetric reflection
      rad=.067;slope=2.02;body=.82;sx=.09*Math.cos(v*9);sy=.10*Math.sin(u*7);
      relief=.15*gauss(Math.sin(v*12+u*3),.25);r=10;g=112;b=166;break;}
    case 2:{// broad rolling crests, blue water under pale turbulent edge
      rad=.110;slope=1.69;body=.80;sx=.24*Math.cos(u*9+v*2+phase);sy=.42*Math.sin(u*5.5+v*3+phase);
      relief=.52*gauss(Math.sin(u*8+v*4+phase)-.88,.17);r=5;g=68;b=124;break;}
    case 3:{// tensioned sheet/ribbons, directional streaks stretched by flow
      rad=.046;slope=1.68;body=.72;sx=.10*Math.cos(v*9);sy=.28*Math.sin(v*12-u*6);
      relief=.32*gauss(Math.sin(u*31-v*19+Math.sin(v*6)),.15);r=36;g=130;b=166;break;}
    case 4:{// thin wet membrane: very transparent center, heavy liquid rim
      rad=.033;slope=1.45;body=.62;sx=.12*Math.sin(u*12+v*3);sy=.11*Math.cos(v*13);
      relief=.34*gauss(Math.sin(u*14-v*10),.22);r=82;g=169;b=207;break;}
    case 5:{// coherent rotational ripples and unstable recirculating rim
      rad=.075;slope=2.0;body=.78;
      {const xx=(u%1+1)%1-.5,yy=v-.42,ang=Math.atan2(yy,xx),rr=Math.hypot(xx,yy);
        const swirl=ang-rr*19+phase;sx=.32*Math.cos(swirl);sy=.34*Math.sin(swirl);relief=.34*gauss(Math.sin(swirl),.16);}
      r=8;g=91;b=141;break;}
    case 6:{// broad meniscus and caustic on weighted droplets
      rad=.125;slope=2.2;body=.82;sx=.054*Math.cos(v*8+phase);sy=.06*Math.sin(u*6+phase);
      r=32;g=102;b=149;break;}
  }
  sx+=(control.detail-.5)*.23*Math.cos(u*23+v*16+phase);
  sy+=(control.detail-.5)*.18*Math.sin(u*17-v*25+phase);
  rad*=.7+.6*control.volume;slope*=.65+.7*control.tension;
  relief*=.25+1.5*control.detail;
  const n=surfaceNormal(p,size,rad,slope,sx,sy),{nx,ny,nz,depth}=n;
  const rx=2*nz*nx,ry=2*nz*ny,rz=2*nz*nz-1;
  const F=.0203+.9797*(1-nz)**5;
  const sky=clamp(.34-.28*ry+.17*rz);
  const deep=1-Math.exp(-Math.max(0,depth)*.55);
  const rim=gauss(depth-.16,.16)*clamp(.49-.30*nx-.34*ny);
  const softbox=gauss((ry+.44+rx*.24),slot===6?.23:.16)*smooth((.65-rx)*1.8);
  const soft=gauss(rx+.46,.35)*gauss(ry+.43,.27);
  const under=gauss(ry-.42,.19)*gauss(rx-.31,.38);
  const light=clamp(softbox*.62+soft*.49+rim*.71+under*.36+F*.74+relief);
  const l=clamp(.49+sky*.58+fbm(u*4.2,v*3.2,seed)*.11);
  opacity=clamp(body+rim*.17+F*.9+softbox*.10+(w?.03:0)+(s?.02:0));
  if(slot===4)opacity=clamp(.42+rim*.62+F*.9+softbox*.55+relief*.6);
  opacity=clamp(opacity*(1.36-.72*control.clarity),.08,1);
  // Different optical silhouettes: the hollow sheet remains translucent,
  // the jet scatters at the torn rim, and the droplet darkens at volume.
  if(slot===3&&n.depth<.29){r+=22;g+=24;b+=18;}
  const mer=slot===6?deep*.27:deep*.14;
  return [mix(r*l*(1-mer),247,light),mix(g*l*(1-mer)+25*(1-deep),252,light),
    mix(b*l*(1-mer*.36)+41*(1-deep),255,light),a*opacity];
}
function water(base:FireRaster,id:WaterKind,slot:VariantSlot,size:number,seed:number,control:WaterControls){
  return variantRaster(waterGeometry(base,id,slot,size,seed,control),size,{
    normalRadius:slot===6?.037:slot===4?.015:.023,
    shade:p=>waterShade(p,size,slot,id,seed,control),
  });
}

/** Film geometry is not the water geometry with a rainbow palette. It is
 * stretched, inflated or drained as a membrane, with its own constructions. */
function filmGeometry(base:FireRaster,id:FilmKind,slot:VariantSlot,size:number,seed:number,control:FilmControls){
  let c=maskFor(base,size,id);
  const spans=spansOf(c,size),lookup=spanMap(spans,c.width);
  const phase=seed*.48,flex=1.45-.9*control.tension;
  switch(slot){
    case 1: // stretched thin continuous film, coherent and delicate
      c=remodel(c,(_x,_y,d,a)=>a*(.24+.76*gauss(d-size*.013,Math.max(1,size*.033))));
      break;
    case 2: // rounded pressure vessels: inflate and weld small cavities
      c=remodel(c,(x,y,d)=>smooth((d+size*(.021+.018*fbm(x/size*6,y/size*5,seed))+1)/2));
      c=roundUnion(c,size*(.010+.022*control.tension));
      c=deformMask(c,(x,y)=>{
        const s=lookup[x];if(!s)return [x,y];
        return [s.center+(x-s.center)*(.88+.09*Math.sin((y-s.top)/size*14+phase)),s.cy+(y-s.cy)*(1-.06*flex)];
      });break;
    case 3: // broad lobed, curved iridescent film with a rotational fold
      c=deformMask(c,(x,y)=>{const s=lookup[x];if(!s)return [x,y];return rotatePoint(x,y,s,size,.74*flex*Math.sin(s.center/size+phase),.45);});
      break;
    case 4: // tensioned membranes: compressed angular folds, cavity wall
      c=remodel(c,(x,y,d,a)=>{
        const f=fbm(x/size*6,y/size*7,seed),faceted=(shapeNoise(x/size*12,y/size*10+seed)-.5)*size*.016;
        return Math.max(a,smooth((d+size*.009+faceted)/2))*(.38+.62*gauss(d-size*.009,Math.max(1,size*(.023+.012*f))));
      });
      c=deformMask(c,(x,y)=>{
        const s=lookup[x];if(!s)return [x,y];const v=(y-s.cy)/size;
        return [s.center+(x-s.center)*(.97+Math.abs(v)*.27),y+size*.029*Math.sin(x/size*10+phase)];
      });break;
    case 5: // drained film: top goes thin, bottom gathers a weighted liquid rim
      c=deformMask(c,(x,y)=>{
        const s=lookup[x];if(!s)return [x,y];
        const t=clamp((y-s.top)/Math.max(1,s.bottom-s.top));
        return [s.center+(x-s.center)/(.86+.24*t),y-size*.073*flex*t*t];
      });break;
    case 6: // oblique pressure / asymmetrical lens, lateral reflective band
      c=deformMask(c,(x,y)=>{
        const s=lookup[x];if(!s)return [x,y];
        const v=(y-s.cy)/size;
        return [s.center+(x-s.center)*.88-v*size*.16,y+size*.067*Math.sin(v*5+phase)];
      });break;
  }
  return {...base,canvas:adjustVolume(c,size,control.volume)};
}
/** Voronoi film network, not independently repeated bubble icons. The two
 * nearest nuclei define real shared cell walls, with irregular curved
 * membrane corners and different drainage throughout a foam structure. */
function filmCells(u:number,v:number,seed:number,density:number){
  const x=u*density+.29*Math.sin(v*13+seed),y=v*density+.21*Math.sin(u*9-seed);
  const ix=Math.floor(x),iy=Math.floor(y);let first=1e9,second=1e9,fx=0,fy=0;
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
    const k=ix+i,l=iy+j,dx=x-(k+.17+.66*shapeHash(k+seed,l)),
      dy=y-(l+.17+.66*shapeHash(k,l+seed+17)),r=dx*dx+dy*dy;
    if(r<first){second=first;first=r;fx=dx;fy=dy;}else if(r<second)second=r;
  }
  return {wall:smooth((.16-(Math.sqrt(second)-Math.sqrt(first)))/.15),cell:clamp(first),nx:fx,ny:fy};
}
function soapShade(p:VariantPixel,size:number,id:FilmKind,slot:VariantSlot,seed:number,control:FilmControls):Color{
  const {u,v,a}=p,foam=id==="soapFoam",pop=id==="soapBubble",single=id==="soapLetter";
  const phase=seed*.39,n=fbm(u*4,v*4,seed),drain=clamp(v);
  let rad=.07,slope=1.7,tx=0,ty=0,film=250,amp=0,opacity=0,scatter=.08,softness=.14;
  switch(slot){
    case 1:rad=.042;slope=2.05;film=124+88*n;opacity=.25;tx=.06*Math.sin(v*9);ty=.1*Math.sin(u*7);break;
    case 2:rad=.11;slope=2.70;film=380+125*n;opacity=.47;scatter=.23;softness=.24;break;
    case 3:rad=.072;slope=1.5;amp=Math.sin(u*5+v*4+2*Math.sin(v*4.7+phase));film=320+240*amp+96*n;opacity=.44;tx=.28*Math.cos(u*5+v*4);ty=.28*Math.sin(v*7-u*4);break;
    case 4:rad=.028;slope=2.4;film=211+31*Math.floor(n*5);opacity=.38;tx=.12*Math.sign(Math.sin(u*7+v*3+phase));ty=.15*Math.sign(Math.cos(v*8-u*2));softness=.08;break;
    case 5:rad=.054+.069*drain;slope=2.05;film=56+470*drain*drain+62*n;opacity=.12+.37*drain;tx=.06*Math.sin(u*13+drain*2);ty=.23*Math.cos(v*14+n*2);break;
    case 6:rad=.09;slope=2.2;film=208+163*clamp(.5+.5*Math.sin(v*4+u*3+phase));opacity=.32;tx=.34*Math.sin(v*4+phase);ty=.063*Math.sin(u*7);softness=.11;break;
  }
  const density=(foam?[29,17,26,32,23,19]:[12,7,13,15,9,8])[slot-1]*(.55+.90*control.detail);
  const cells=single?undefined:filmCells(u,v,seed,density);
  if(cells){tx+=cells.nx*(foam?.70:.98);ty+=cells.ny*(foam?.70:.98);film+=cells.cell*97;}
  rad*=.70+.60*control.volume;slope*=.65+.70*control.tension;
  const {nx,ny,nz,depth}=surfaceNormal(p,size,rad,slope,tx,ty);
  const rx=2*nz*nx,ry=2*nz*ny,F=.0203+.9797*(1-nz)**5;
  const cosInside=Math.sqrt(1-(1-nz*nz)/(1.333*1.333));
  film=Math.max(17,film*(.30+1.40*control.thickness)+(1-nz)*42+(control.detail-.5)*102*Math.sin(u*18+v*15+phase));
  const interference=(lambda:number)=>.5-.5*Math.cos(4*Math.PI*1.333*film*cosInside/lambda);
  const rim=gauss(depth-.10,slot===4?.09:.19)*clamp(.56-.32*nx-.30*ny);
  let refl=gauss(rx+.40,softness*1.2)*gauss(ry+.48,softness*1.7);
  if(slot===6)refl=gauss(rx+.38+.17*ry,.075)*smooth(.92-ry*.65)+gauss(rx-.47,.20)*.42;
  const glint=clamp(refl*.93+rim*.89+F*.78+gauss(ry+.53+rx*.21,softness*.54)*.23);
  if(foam)scatter=.37+.45*(cells?.wall??0);
  else if(pop)scatter=.14+.15*(cells?.wall??0);
  const c=[650,530,450].map(lambda=>mix(40+215*interference(lambda),241,scatter));
  const gray=(c[0]+c[1]+c[2])/3,iridescence=control.iridescence*2;
  for(let k=0;k<3;k++)c[k]=clamp(gray+(c[k]-gray)*iridescence,0,255);
  const wall=cells?.wall??0;
  const aFilm=clamp((opacity+rim*.47+glint*.28+wall*(foam?.42:.28)+F*.76)*(1.4-.8*control.clarity),.05,.98);
  if(slot===1)return [mix(c[0],255,glint),mix(c[1],255,glint),mix(c[2],255,glint),a*aFilm];
  if(slot===4) return [mix(c[0]*.86+20,255,glint+wall*.33),mix(c[1]*.90+20,255,glint+wall*.33),mix(c[2]*.96+20,255,glint+wall*.33),a*clamp(aFilm+.18*gauss(depth-.13,.26))];
  return [mix(c[0],255,glint+wall*.15),mix(c[1],255,glint+wall*.15),mix(c[2],255,glint+wall*.15),a*aFilm];
}
function soap(base:FireRaster,id:FilmKind,slot:VariantSlot,size:number,seed:number,control:FilmControls){
  return variantRaster(filmGeometry(base,id,slot,size,seed,control),size,{normalRadius:slot===2?.025:.012,shade:p=>soapShade(p,size,id,slot,seed,control)});
}

/** Six different advection/density operators, not an opaque gray font
 * painted with smoke texture. The source is itself a translucent plume. */
function smoke(base:FireRaster,slot:VariantSlot,size:number,seed:number,control:SmokeControls):FireRaster{
  const src=pixelsOf(base.canvas),w=base.canvas.width,h=base.canvas.height,{canvas,ctx}=blank(w,h),phase=seed*.13;
  const im=ctx.createImageData(w,h),out=im.data,top=base.baseline-size*.72;
  const spans=spansOf(maskFor(base,size,false),size),lookup=spanMap(spans,w);
  const density=new Float32Array(w*h),flow=.4+1.2*control.flow,spread=.4+1.2*control.spread,turbulence=.4+1.2*control.turbulence,volume=.6+.8*control.volume;
  const sample=(x:number,y:number)=>{
    const u=x/size,v=(y-top)/size,s=lookup[Math.round(clamp(x,0,w-1))];
    x+=(flow-1)*size*.12*Math.sin(v*5+phase)+(turbulence-1)*size*.06*Math.cos(u*11+v*8+phase);
    if(s)x=s.center+(x-s.center)/(1+(spread-1)*.20);
    if(x<1||y<1||x>=w-1||y>=h-1)return 0;
    const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,i=(iy*w+ix)*4;
    return ((src[i+3]*(1-fx)+src[i+7]*fx)*(1-fy)+(src[i+w*4+3]*(1-fx)+src[i+w*4+7]*fx)*fy)/255;
  };
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const u=x/size,v=(y-top)/size,n=fbm(u*4*turbulence+v*.6,v*4*turbulence,seed),s=lookup[x];
    let a=0;
    switch(slot){
      case 1:{// slow rising laminar plumes with natural curved tails
        const bend=size*.075*flow*Math.sin(v*4+phase+u*2),up=Math.max(0,1-v);
        a=Math.max(sample(x+bend,y),sample(x+bend*.85,y+size*.10*spread)*(up*.27+.16));break;}
      case 2:{// vortex: rotate local air and layer recirculating eddies
        const q=s?rotatePoint(x,y,s,size,1.45*turbulence,.48):[x,y];
        a=Math.max(sample(q[0],q[1]),sample(q[0]+size*.046*Math.sin(v*7),q[1]+size*.038)*.50);break;}
      case 3:{// dense billows: union of neighboring density volumes
        const d=size*(.026+.021*n)*spread*volume,sx=x+size*.04*Math.sin(u*10+v*6),sy=y+size*.06*Math.sin(v*8-u*4+phase);
        a=Math.max(sample(sx,sy),sample(sx+d,sy)*.88,sample(sx-d,sy)*.88,sample(sx,sy+d)*.83);
        a=Math.pow(a,.65)*1.12;break;}
      case 4:{// horizontal mist spreads and thins; letters live in the fog
        const d=size*.085*spread,by=y+size*.018*Math.sin(u*9),shift=size*.10*Math.sin(v*5+phase);
        a=(sample(x+shift,by)*.45+sample(x+shift-d,by)*.20+sample(x+shift+d,by)*.20+sample(x+shift-2*d,by)*.075+sample(x+shift+2*d,by)*.075);
        a*=.74+.18*Math.sin(v*19+phase);a=Math.max(a,sample(x+shift*.25,y)*.46);break;}
      case 5:{// helical wisps: stretch as the smoke rises, alternating curl
        const rise=clamp(1-v,0,1.5),dx=size*(.144*rise*Math.sin(v*9+u*3+phase));
        a=Math.max(sample(x+dx,y),sample(x-dx*.62,y+rise*size*.11*spread)*.41);
        a*=.49+.51*smooth((Math.sin(v*11+u*4+phase)+.61));break;}
      case 6:{// dissipation: density splits into irregular rising filaments
        const shift=size*.106*turbulence*(n-.5),edge=fbm(u*11+v*2,v*12,seed+23);
        a=sample(x+shift,y+size*.034*Math.cos(u*8+v*5));
        const tear=smooth((edge-.34)*2.8),fade=clamp(.48+.53*v);
        a*=.37+.63*tear*fade;
        a=Math.max(a,sample(x,y)*.27);break;}
    }
    density[y*w+x]=clamp(a*(.35+control.density*1.3)*volume);
  }
  const palette:readonly [number,number,number]=slot===3?[138,145,159]:slot===4?[207,214,224]:slot===6?[152,163,185]:slot===2?[181,185,194]:slot===5?[188,204,215]:[167,179,203];
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=y*w+x,a=density[i];if(a<.009)continue;
    const u=x/size,v=(y-top)/size,n=fbm(u*5.4,v*5.1,seed),f=fbm(u*17*(.5+control.detail)+2*n,v*15*(.5+control.detail)+2*n,seed+29);
    // Approximate extinction and scattering through the warped volume.
    const shadow=(density[i+w]-density[i-w])*.8+(density[i+1]-density[i-1])*.46;
    const thickness=1-Math.exp(-a*2.2);
    const light=clamp(.35+.31*n+.23*f+shadow*(slot===3?1.4:1.0)+(slot===4?.12:0));
    const visible=slot===6?(.57+.43*f):slot===3?(.79+.21*f):(.64+.36*f);
    const k=i*4;
    out[k]=mix(slot===3?15:33,palette[0],light)+thickness*18;
    out[k+1]=mix(slot===3?19:40,palette[1],light)+thickness*16;
    out[k+2]=mix(slot===3?25:46,palette[2],light)+thickness*13;
    out[k+3]=255*clamp(a*visible);
  }
  ctx.putImageData(im,0,0);return {...base,canvas};
}

/** Default drops use the same continuous geometry as the new liquid forms,
 * but keep independent optical behavior: a single broad liquid lens with
 * curved studio reflections and smooth transmission, no embossed outline. */
export function renderWaterDropOriginal(text:string,font:string,size:number):FireRaster{
  const source=fluidGlyphBase(text,font,size,"waterDrops",37);
  return variantRaster(source,size,{normalRadius:.037,shade(p){
    const n=surfaceNormal(p,size,.115,2.1,
      .07*Math.cos(p.u*5.1+p.v*3),.08*Math.sin(p.v*6.2-p.u*2.4));
    const {nx,ny,nz,depth}=n,rx=2*nz*nx,ry=2*nz*ny,rz=2*nz*nz-1;
    const F=.0203+.9797*(1-nz)**5;
    const soft=gauss(rx+.42,.40)*gauss(ry+.48,.31);
    const box=gauss(ry+.42+rx*.19,.13)*smooth((.77-rx)*1.4);
    const under=gauss(ry-.51,.18)*gauss(rx-.29,.43);
    const meniscus=gauss(depth-.13,.19)*clamp(.46-.29*nx-.33*ny);
    const refraction=clamp(.44+.24*fbm(p.u*3.6+nx*.7,p.v*3.6+ny*.7,37)+.12*rz-.12*ry);
    const depthTint=1-Math.exp(-depth*.40),glint=clamp(soft*.66+box*.54+under*.47+meniscus*.56+F*.70);
    const l=clamp(.46+refraction*.56),op=clamp(.54+F*.76+glint*.34+meniscus*.22+depthTint*.08);
    return [mix(32*l*(1-depthTint*.44)+10,250,glint),mix(127*l*(1-depthTint*.2)+34,253,glint),
      mix(171*l+46,255,glint),p.a*op];
  }});
}

export function renderLiquidVariant(base:FireRaster,id:string,slot:VariantSlot,size:number,text:string,font:string,options?:GraphyVariantOptions):FireRaster{
  const seed=1+Math.floor(shapeHash(hashKind(id),slot)*97);
  if(id==="smoke")return smoke(base,slot,size,seed,smokeControls(options));
  if(filmId(id))return soap(base,id,slot,size,seed,filmControls(options));
  if(waterId(id))return water(text&&font?fluidGlyphBase(text,font,size,id,seed):base,id,slot,size,seed,waterControls(options));
  return base;
}
