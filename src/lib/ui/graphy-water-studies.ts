import type { FireRaster } from "./graphy-fire-renderer";
import { glyphMask, insideDistance, pixelsOf, deformMask, topAt } from "./graphy-shape";
import { graphyParam, type GraphyVariantOptions } from "./graphy-variant-options";
import { clamp, shapeNoise, shapeHash, smooth, type VariantSlot } from "./graphy-variant-kernel";

type Glyph = {left:number;right:number;top:number;bottom:number;cx:number;cy:number;seed:number};
type Controls=ReturnType<typeof settings>;
type Vec=[number,number,number];
const TAU=Math.PI*2;
function settings(options?:GraphyVariantOptions){
  return {flow:graphyParam(options,"flow"),volume:graphyParam(options,"volume"),
    tension:graphyParam(options,"tension"),clarity:graphyParam(options,"clarity"),
    spread:graphyParam(options,"spread"),detail:graphyParam(options,"detail")};
}
function surface(w:number,h:number){
  const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  if(!ctx)throw new Error("Canvas indisponível.");
  return {canvas,ctx};
}
function spans(g:ReturnType<typeof glyphMask>,text:string,font:string,size:number):Glyph[]{
  const ctx=g.canvas.getContext("2d")!;ctx.font=font;const pixels=pixelsOf(g.canvas);
  let prefix="";const result:Glyph[]=[];
  const tokens=typeof Intl.Segmenter==="function"?Array.from(new Intl.Segmenter(undefined,{granularity:"grapheme"}).segment(text||"Texto"),s=>s.segment):Array.from(text||"Texto");
  tokens.forEach((ch,seed)=>{
    const x0=g.left+ctx.measureText(prefix).width;prefix+=ch;
    const x1=g.left+ctx.measureText(prefix).width;
    if(/^\s+$/u.test(ch)||x1<=x0)return;
    const left=Math.max(1,Math.floor(x0-size*.018)),right=Math.min(g.width-1,Math.ceil(x1+size*.018));
    let top=g.height,bottom=0;
    for(let x=left;x<right;x++)for(let y=1;y<g.height-1;y++)if(pixels[(y*g.width+x)*4+3]>145){top=Math.min(y,top);bottom=Math.max(y,bottom);}
    if(bottom>top)result.push({left,right,top,bottom,cx:(x0+x1)/2,cy:(top+bottom)/2,seed});
  });
  return result;
}
function nearest(glyphs:Glyph[],w:number,size:number){
  const map:(Glyph|undefined)[]=Array(w);let p=0;
  for(let x=0;x<w;x++){
    while(p<glyphs.length-1&&x>(glyphs[p].cx+glyphs[p+1].cx)/2)p++;
    const g=glyphs[p];
    if(g&&x>=g.left-size*.44&&x<=g.right+size*.44)map[x]=g;
  }
  return map;
}
function rounded(ctx:CanvasRenderingContext2D,x:number,y:number,rx:number,ry:number,angle:number){
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,TAU);ctx.fill();
}
function crown(ctx:CanvasRenderingContext2D,x:number,y:number,dir:number,s:number,thick:number,seed:number){
  // Breaking wave: a broad accelerating sheet and an irregular overturning
  // lip. No perfect circular hook; the thick base flows into the glyph.
  ctx.save();ctx.translate(x,y);ctx.rotate((seed-.5)*.26);ctx.scale(dir,1);ctx.beginPath();
  ctx.moveTo(-thick*2.35,thick*.95);
  ctx.bezierCurveTo(-s*.21,-s*.23,s*.14,-s*.76,s*.61,-s*.72);
  ctx.bezierCurveTo(s*.86,-s*.74,s*(.91+seed*.09),-s*.49,s*.97,-s*.38);
  ctx.bezierCurveTo(s*.80,-s*.58,s*.64,-s*.46,s*.70,-s*.29);
  ctx.bezierCurveTo(s*.52,-s*.39,s*.32,-s*.34,s*.22,-s*.15);
  ctx.bezierCurveTo(s*.08,-s*.01,thick*.42,thick*.24,thick*1.95,thick*.77);
  ctx.closePath();ctx.fill();ctx.restore();
}
function splitJet(ctx:CanvasRenderingContext2D,x:number,y:number,dir:number,s:number,r:number,seed:number,tension:number){
  // A coherent jet thins toward its neck. The final fragment travels along
  // the tangent of that neck: no repeating, disconnected drop-template.
  ctx.save();ctx.translate(x,y);ctx.scale(dir,1);ctx.beginPath();
  ctx.moveTo(-r*.9,r*.88);
  ctx.bezierCurveTo(r*.20,-s*.12,s*.43,-s*.56,s*.84,-s*.59);
  ctx.bezierCurveTo(s*.99,-s*.61,s*.86,-s*.47,s*.75,-s*.46);
  ctx.bezierCurveTo(s*.42,-s*.40,r*.4,-r*.9,r*1.04,r*.73);
  ctx.closePath();ctx.fill();
  const z=.82+.20*(1-tension),drop=r*(.28+seed*.20);
  rounded(ctx,s*(z+.22),-s*(.66+seed*.09),drop*1.7,drop*.65,-.48);
  if(seed>.6)rounded(ctx,s*(z+.39),-s*.73,drop*.54,drop*.37,-.42);
  ctx.restore();
}
function veil(ctx:CanvasRenderingContext2D,x:number,y:number,dir:number,s:number,r:number){
  // The thin, broad sheet has a single trailing free edge and a heavier
  // retracted rim. Rounded holes are punched in the sheet in a separate pass.
  ctx.save();ctx.translate(x,y);ctx.scale(dir,1);ctx.beginPath();
  ctx.moveTo(-r*1.4,-r*.22);
  ctx.bezierCurveTo(s*.10,-s*.24,s*.66,-s*.13,s*.86,-s*.03);
  ctx.bezierCurveTo(s*.98,s*.07,s*.75,s*.17,s*.61,s*.19);
  ctx.bezierCurveTo(s*.37,s*.29,s*.14,s*.34,-r*.2,r*.84);
  ctx.closePath();ctx.fill();ctx.restore();
}
function cutHoles(canvas:HTMLCanvasElement,size:number,k:Controls,seed:number){
  const ctx=canvas.getContext("2d")!,a=pixelsOf(canvas),w=canvas.width,h=canvas.height;
  const d=insideDistance(a,w,h),step=Math.max(5,size*.19),points:[number,number][]=[];
  for(let y=Math.ceil(step);y<h-step;y+=step)for(let x=Math.ceil(step);x<w-step;x+=step){
    const ix=Math.round(x+(shapeHash(x,y+seed)-.5)*step*.82),iy=Math.round(y+(shapeHash(x+seed,y)-.5)*step*.82);
    if(ix<2||iy<2||ix>=w-2||iy>=h-2)continue;
    const depth=d[iy*w+ix],radius=Math.min(size*(.018+.024*k.detail),depth*.41);
    if(radius<size*.016||depth<size*.046||shapeHash(x,y)>.38+.36*k.detail)continue;
    if(points.some(([px,py])=>Math.hypot(ix-px,iy-py)<size*.12))continue;
    points.push([ix,iy]);
    ctx.globalCompositeOperation="destination-out";
    rounded(ctx,ix,iy,radius*(1.1+.5*shapeHash(x,y+17)),radius*(.58+.35*shapeHash(y,x+13)),shapeHash(x,y+29)*Math.PI);
  }
  ctx.globalCompositeOperation="source-over";
}
/** The surface-tension rounded laminar body: signed-distance dilation
 * varies along the continuous stream, rounding terminals and thinning
 * intermediate necks. This is geometry, independent of the optical shader. */
function flowingContour(source:HTMLCanvasElement,size:number,k:Controls){
  const w=source.width,h=source.height,a=pixelsOf(source),inverse=a.slice();
  for(let j=3;j<a.length;j+=4)inverse[j]=255-a[j];
  const inside=insideDistance(a,w,h),outside=insideDistance(inverse,w,h),raw=surface(w,h);
  const im=raw.ctx.createImageData(w,h),p=im.data;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const q=y*w+x,sign=a[q*4+3]>127?inside[q]-.5:.5-outside[q];
    const u=x/size,v=y/size,bend=shapeNoise(u*4.1+shapeNoise(u*2.2,v*2.2),v*3.4);
    const rise=size*(.007+.014*k.volume+.045*(bend-.5)*(.75+.5*k.spread));
    const alpha=clamp(sign+rise+.5);if(alpha<=0)continue;
    const j=q*4;p[j]=p[j+1]=p[j+2]=255;p[j+3]=Math.round(alpha*255);
  }
  raw.ctx.putImageData(im,0,0);
  const rounded=surface(w,h);
  rounded.ctx.filter=`blur(${Math.max(.8,size*(.011+.013*k.tension))}px)`;
  rounded.ctx.drawImage(raw.canvas,0,0);rounded.ctx.filter="none";
  const out=rounded.ctx.getImageData(0,0,w,h);
  for(let i=0;i<out.data.length;i+=4){
    out.data[i]=out.data[i+1]=out.data[i+2]=255;
    out.data[i+3]=Math.round(255*smooth((out.data[i+3]/255-.28)/.43));
  }
  rounded.ctx.putImageData(out,0,0);return rounded.canvas;
}
function geometry(text:string,font:string,slot:VariantSlot,size:number,k:Controls){
  const g=glyphMask(text,font,size,slot===1||slot===4?.34:.55,slot===4?.39:.33,.38),{width:w,height:h}=g;
  const c=g.canvas.getContext("2d")!;c.font=font;c.textBaseline="alphabetic";c.lineJoin="round";
  c.strokeStyle="#fff";c.lineWidth=size*(slot===4?.068:slot===1?.033:slot===5?.051:.050)*(.60+.80*k.volume);
  c.strokeText(text||"Texto",g.left,g.baseline);
  const gs=spans(g,text,font,size),map=nearest(gs,w,size);
  const flow=.55+.90*k.flow,spread=.60+.8*k.spread,tension=.60+.80*k.tension;
  const warped=deformMask(g.canvas,(x,y)=>{
    const q=map[x];if(!q)return [x,y];
    const localX=(x-q.cx)/size,localY=(y-q.cy)/size,t=(y-q.top)/Math.max(1,q.bottom-q.top);
    const noise=shapeNoise(localX*3+q.seed*7,localY*4)-.5;
    const phase=shapeHash(q.seed,81)*TAU,dir=q.seed%2?1:-1;
    if(slot===1){
      // Single smooth, rounded laminar column; broad variation of cross
      // section is coherent along each stroke instead of parallel lines.
      const lean=size*flow*spread*(.075*Math.sin(t*4.1+phase)+.10*(t-.5));
      const swell=1+(.16+.13*k.volume)*Math.sin(t*4.2+phase)*.73
        -(.069+.052*(1-k.tension))*Math.exp(-Math.pow((t-.38)/.17,2));
      return [q.cx+(x-q.cx-lean)/swell,y+size*.058*Math.sin(localX*4+phase)];
    }
    if(slot===2){
      const roll=.125*flow*Math.sin((x-g.left)/size*4.2+.24)+.056*flow*Math.sin(t*3);
      return [x+size*dir*(.13*(t-.47)+.044*Math.sin(t*6+phase))*spread,y+size*roll];
    }
    if(slot===3){
      const skew=.21*flow*(t-.3)+.045*Math.sin(t*7+phase);
      const pinch=1-.22/tension*Math.exp(-Math.pow((t-.18)/.16,2));
      return [q.cx+(x-q.cx-size*dir*skew)/pinch,y+size*.066*Math.sin(localX*4+t*2.7+phase)];
    }
    if(slot===4){
      const sag=spread*(.058*Math.cos(localX*5+phase)+.14*Math.pow(Math.max(0,t),2));
      const smear=1+.19*k.spread*Math.sin(t*3+phase);
      return [q.cx+(x-q.cx)/smear+size*.079*flow*Math.sin(t*3+phase),y-size*sag];
    }
    // Differential rotation, strongest toward the eye, not a rigid rotation.
    const r=Math.hypot(localX,localY),a=Math.atan2(localY,localX);
    const middle=Math.abs(q.cx-(g.left+(g.width-g.left-size*.38)/2))<size*.85;
    const swirl=dir*flow*(middle?.59:.38)*Math.exp(-Math.pow(r/(.43+.13*spread),2));
    const swell=1+.14*Math.exp(-Math.pow((r-.28)/.20,2))*(.55+k.volume*.9);
    return [q.cx+size*r*Math.cos(a+swirl)/swell+noise*size*.015,
      q.cy+size*r*Math.sin(a+swirl)/swell+size*.045*flow*Math.sin(a+swirl)];
  });
  const ctx=warped.getContext("2d")!;ctx.fillStyle="#fff";const p=pixelsOf(warped);
  gs.forEach((q,i)=>{
    const dir=shapeHash(i,53)>.5?1:-1;
    // Anchor a sculpted structure to an actual stroke, including fonts with
    // counters and accents. The crest is not repeated across columns.
    let xx=Math.round(q.cx+(q.right-q.left)*(.11+shapeHash(i,72)*.16)*dir);
    xx=clamp(xx,2,w-3);
    function bodyTop(px:number){
      let top=topAt(p,w,h,px);
      if(top>=h)return top;
      let y=top;while(y<h-1&&p[(y*w+px)*4+3]>130)y++;
      // A detached diacritic is not the root of the water wave. Prefer a
      // longer stroke below it when available, preserving the accent itself.
      if(y-top<size*.065){
        let next=y;while(next<h-1&&p[(next*w+px)*4+3]<150)next++;
        if(next<g.baseline&&next<h-1)top=next;
      }
      return top;
    }
    let yy=bodyTop(xx);
    if(yy>=h){xx=Math.round(q.cx);yy=bodyTop(xx);}
    if(yy>=h)return;
    const root=Math.min(yy+size*.022,h-3),room=Math.min(size*.46*spread,yy*.88,size*.54);
    const r=size*(.036+.024*k.volume);
    if(slot===2&&room>size*.09&&(i===Math.floor(gs.length*.54)||gs.length>3&&i===0))crown(ctx,xx,root,dir,room*(i===0?.69:1.0),r*1.55,shapeHash(i,61));
    if(slot===3&&room>size*.08&&(i===0||i===gs.length-1||shapeHash(i,77)>.35))splitJet(ctx,xx,root,dir,room*(.77+.28*shapeHash(i,12)),r*1.32,shapeHash(i,41),k.tension);
    if(slot===4){
      const px=clamp(q.cx+(q.right-q.left)*.13*dir,2,w-3);
      let bottom=h-2;while(bottom>0&&p[(bottom*w+Math.round(px))*4+3]<150)bottom--;
      if(bottom>1)veil(ctx,px,bottom-size*.025,dir,size*(.19+.10*shapeHash(i,34))*spread,r*1.4);
    }
    
  });
  if(slot===2&&gs.length>1){
    // A short liquid run joins two neighboring lower strokes only when the
    // underlying glyphs give real endpoints. It creates a shared wave,
    // rather than discrete ornaments or a flat background.
    const a=gs[Math.floor((gs.length-1)*.5)],b=gs[Math.floor((gs.length-1)*.5)+1];
    const ix=Math.round(a.cx+(a.right-a.left)*.19),jx=Math.round(b.cx-(b.right-b.left)*.19);
    const bottom=(x:number)=>{let y=h-2;while(y>1&&p[(y*w+x)*4+3]<150)y--;return y;};
    const y0=bottom(ix),y1=bottom(jx);
    if(y0>1&&y1>1&&jx-ix<size*.72&&jx>ix){
      ctx.lineWidth=size*(.026+.025*k.volume);ctx.lineCap="round";
      ctx.strokeStyle="#fff";ctx.beginPath();ctx.moveTo(ix,y0-size*.012);
      ctx.bezierCurveTo(ix+(jx-ix)*.32,y0+size*.10,jx-(jx-ix)*.22,y1+size*.13,jx,y1-size*.012);ctx.stroke();
    }
  }
  if(slot===4)cutHoles(warped,size,k,19);
  return {...g,canvas:slot===1?flowingContour(warped,size,k):warped};
}
/** Weighted box filter only on the height field. The actual liquid geometry
 * and perforations remain intact and antialiased. */
function blurField(input:Float32Array,w:number,h:number,r:number){
  let a:Float32Array=input,b:Float32Array=new Float32Array(a.length);
  for(let pass=0;pass<2;pass++){
    for(let y=0;y<h;y++){
      let sum=0;for(let k=-r;k<=r;k++)sum+=a[y*w+Math.max(0,Math.min(w-1,k))];
      for(let x=0;x<w;x++){
        b[y*w+x]=sum/(r*2+1);sum+=a[y*w+Math.min(w-1,x+r+1)]-a[y*w+Math.max(0,x-r)];
      }
    }
    [a,b]=[b,a];
    for(let x=0;x<w;x++){
      let sum=0;for(let k=-r;k<=r;k++)sum+=a[Math.max(0,Math.min(h-1,k))*w+x];
      for(let y=0;y<h;y++){
        b[y*w+x]=sum/(r*2+1);sum+=a[Math.min(h-1,y+r+1)*w+x]-a[Math.max(0,y-r)*w+x];
      }
    }
    [a,b]=[b,a];
  }
  return a;
}
function norm(x:number,y:number,z=1):Vec{const m=Math.hypot(x,y,z)||1;return [x/m,y/m,z/m];}
function dot(a:Vec,b:Vec){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
const lightA=norm(-.48,-.78,.43),lightB=norm(.76,-.30,.57),lightC=norm(-.12,.91,.29);
function linearToSrgb(v:number){v=clamp(v);return 255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055);}
function lighting(n:Vec,k:Controls,slot:VariantSlot,u:number,v:number){
  const [nx,ny,nz]=n,r:Vec=[2*nz*nx,2*nz*ny,2*nz*nz-1];
  // Water's air interface: Fresnel F0 ~0.020 with n≈1.333.
  const f0=((1.333-1)/(1.333+1))**2,f=f0+(1-f0)*((1-nz)**5);
  const width=slot===4?.14:.075;
  const glint=(dir:Vec,power:number,w:number)=>power*Math.exp(-(1-clamp(dot(r,dir),0,1))/w);
  // Broad soft sky and localized reflected luminaires, evaluated along actual
  // optical surface normals, not bands in text space.
  const strip=Math.exp(-Math.pow((r[1]+.43+r[0]*.22)/.09,2))*clamp(.70-r[0]*.30);
  const highlights=glint(lightA,1.10,width)+glint(lightB,.90,width*.58)+glint(lightC,.52,width*.55)+strip*.68;
  const sky=clamp(.45-r[1]*.31+r[2]*.14);
  // Continuously curved backlight, a 2.5D transmission approximation when
  // the exported PNG has no known background. Not a ray-traced scene.
  const refract=shapeNoise(u*2.5+nx*.34,v*2.5+ny*.34);
  return {f,sky,highlights,refract};
}
/** Draft 7–11 only: coherent liquid silhouette, capillary curvature, and
 * dielectric lighting. The original and prior six presets never call this. */
export function renderWaterStudy(_base:FireRaster,_id:string,slot:VariantSlot,size:number,text:string,font:string,options?:GraphyVariantOptions):FireRaster{
  const k=settings(options),g=geometry(text,font,slot,size,k);
  const {width:w,height:h}=g,alpha=pixelsOf(g.canvas),raw=insideDistance(alpha,w,h);
  const radius=Math.max(1,Math.round(size*(.012+.014*k.tension)));
  const d=blurField(raw.slice(),w,h,radius),height=new Float32Array(d.length);
  // Thin sheets carry a flat center and a thicker retracted meniscus. Jets
  // and laminar threads carry a deeper rounded section across the stroke.
  const roll=size*(slot===4?.045:slot===1?.115:.083)*(.72+.56*k.volume);
  const relief=size*(slot===4?.036:.083)*(.73+.54*k.volume);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=y*w+x;if(alpha[i*4+3]<2)continue;
    const u=(x-g.left)/size,v=(y-(g.baseline-g.ascent))/size;
    const curve=1-Math.exp(-Math.max(0,d[i])/roll*2.1);
    const low=shapeNoise(u*(slot===1?2.1:3.4),v*(slot===1?2.5:4.1))-.5;
    const amp=(slot===1?.035:slot===4?.10:.14)*(.5+k.detail);
    if(slot===5){
      // One broad recirculating height ridge modulates the continuous
      // liquid's normals. The warped outline itself is the vortex; the
      // ridge makes the rotational motion visible as an optical caustic.
      const px=u-(w/size-.7)*.46,py=v-.37,r=Math.hypot(px,py);
      const roll=.5+.5*Math.cos(Math.atan2(py,px)-r*6.1);
      height[i]=relief*(curve+low*amp*curve+curve*roll*.22*(.65+.70*k.detail));
    }else height[i]=relief*(curve+low*amp*curve);
  }
  const {canvas,ctx}=surface(w,h),im=ctx.createImageData(w,h),out=im.data;
  const delta=Math.max(1,Math.round(size*.012)),inv=1/(2*delta);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=y*w+x,a=alpha[i*4+3];if(a<1)continue;
    const u=(x-g.left)/size,v=(y-(g.baseline-g.ascent))/size;
    const hL=height[y*w+Math.max(0,x-delta)],hR=height[y*w+Math.min(w-1,x+delta)];
    const hU=height[Math.max(0,y-delta)*w+x],hD=height[Math.min(h-1,y+delta)*w+x];
    const n=norm((hL-hR)*inv*3.5,(hU-hD)*inv*3.5);
    const optical=lighting(n,k,slot,u,v),depth=clamp(raw[i]/(size*.10));
    const film=slot===4?.34:slot===1?.58:.49;
    const path=(film+.6*depth)/Math.max(.55,n[2]);
    const ripple=shapeNoise(u*6+n[0]*.27,v*5+n[1]*.25);
    const caustic=Math.exp(-Math.pow((ripple-.53)/.035,2))*.20*smooth(depth*1.6)*(.55+.90*k.detail);
    const spec=clamp(optical.highlights*.78+optical.f*.85+caustic);
    const bright=.21+.32*optical.sky+.13*optical.refract;
    // Beer-Lambert colored extinction: red is absorbed more strongly than
    // blue; a turquoise visual stylization remains readable on any backdrop.
    const absorption=[4.1,1.22,.25],outColor:Vec=[0,0,0];
    for(let ch=0;ch<3;ch++){
      const transmitted=bright*Math.exp(-absorption[ch]*path*(.68+.64*(1-k.clarity)));
      const blueBoost=[.011,.13,.35][ch]*(.6+.4*depth);
      outColor[ch]=(1-optical.f)*(transmitted*.82+blueBoost)+spec*(.58+.42*optical.sky);
    }
    const edge=smooth((raw[i]/size)/.025);
    const opacity=clamp((slot===4?.48:.67)+depth*(slot===4?.18:.13)+(1-edge)*.12+spec*.44+(.5-k.clarity)*.22,.35,1);
    const o=i*4;out[o]=linearToSrgb(outColor[0]);out[o+1]=linearToSrgb(outColor[1]);out[o+2]=linearToSrgb(outColor[2]);out[o+3]=Math.round(a*opacity);
  }
  ctx.putImageData(im,0,0);
  return {canvas,baseline:g.baseline,left:g.left,fontAscent:g.fontAscent,fontDescent:g.fontDescent};
}

