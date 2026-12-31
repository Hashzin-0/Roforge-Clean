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
  // The crest is a continuous overturning sheet: broad accelerating
  // shoulder, hollow curl, rolled lip and a short collapsing tongue.
  // All meet the actual glyph's wet stroke, not a pasted wave icon.
  ctx.save();ctx.translate(x,y);ctx.rotate((seed-.5)*.12);ctx.scale(dir,1);ctx.beginPath();
  ctx.moveTo(-thick*2.8,thick*1.8);
  ctx.bezierCurveTo(-s*.38,s*.14,-s*.25,-s*.72,s*.36,-s*.88);
  ctx.bezierCurveTo(s*.72,-s*1.01,s*1.08,-s*.83,s*1.11,-s*.47);
  ctx.bezierCurveTo(s*1.14,-s*.31,s*1.035,-s*.13,s*.94,-s*.12);
  ctx.bezierCurveTo(s*.84,-s*.11,s*.88,-s*.23,s*.91,-s*.31);
  ctx.bezierCurveTo(s*.99,-s*.50,s*.75,-s*.65,s*.57,-s*.57);
  ctx.bezierCurveTo(s*.29,-s*.47,s*.26,-s*.16,s*.36,s*.00);
  ctx.bezierCurveTo(s*.43,s*.16,s*.25,s*.26,thick*1.85,thick*1.80);
  ctx.bezierCurveTo(thick*.43,thick*2.5,-thick*1.0,thick*2.45,-thick*2.8,thick*1.8);
  ctx.closePath();ctx.fill();
  // An asymmetrical splash fragment tears from the lip, stretched along
  // the local tangent. Very sparse, no grid of identical drops.
  if(seed>.38){rounded(ctx,s*1.18,-s*.31,thick*.46,thick*.91,-.53);
    if(seed>.69)rounded(ctx,s*1.27,-s*.09,thick*.18,thick*.39,-.67);}
  ctx.restore();
}
function splitJet(ctx:CanvasRenderingContext2D,x:number,y:number,dir:number,s:number,r:number,seed:number,tension:number){
  // A free liquid jet exits the glyph as a wide shoulder, bends, necks
  // down and undergoes capillary breakup. Detached fragments follow a
  // single trajectory and shrink irregularly, never stamp an emoji.
  const lean=.75+.35*seed,flight=1.1+.25*(1-tension);
  ctx.save();ctx.translate(x,y);ctx.scale(dir,1);ctx.beginPath();
  ctx.moveTo(-r*1.5,r*1.45);
  ctx.bezierCurveTo(-r*1.2,-r*.49,s*.11,-s*.40,s*.49*lean,-s*.73);
  ctx.bezierCurveTo(s*.76*lean,-s*.94,s*.99*lean,-s*.86,s*1.12*lean,-s*.74);
  ctx.bezierCurveTo(s*1.17*lean,-s*.69,s*1.08*lean,-s*.66,s*.99*lean,-s*.72);
  ctx.bezierCurveTo(s*.79*lean,-s*.82,s*.65*lean,-s*.56,s*.49*lean,-s*.38);
  ctx.bezierCurveTo(s*.25*lean,-s*.11,r*.95,r*.64,r*1.2,r*1.41);
  ctx.bezierCurveTo(r*.30,r*1.69,-r*.8,r*1.76,-r*1.5,r*1.45);
  ctx.closePath();ctx.fill();
  for(let i=0;i<4;i++){
    const v=shapeHash(Math.round(seed*997)+i*19,43),t=(i+1)/4;
    const dx=s*lean*(1.19+t*.38*flight),dy=-s*(.72+.12*t-.19*t*t);
    const rr=r*(.40-.33*t)*(.70+.60*v);
    if(rr>1)rounded(ctx,dx,dy,rr*(1.5+.7*v),rr*(.65+.3*t),(.21+.4*t));
  }
  ctx.restore();
}
/** Tapered continuous free-surface spiral. Its wide entrance is the
 * real glyph stroke; radius decreases as the water recirculates, so the
 * inner eye is empty transparent space. Sampling only creates its shape,
 * shading still follows the same dielectric interface. */
function vortexTongue(ctx:CanvasRenderingContext2D,x:number,y:number,cx:number,cy:number,size:number,k:Controls,dir:number){
  const radius=Math.hypot(x-cx,y-cy),start=Math.atan2(y-cy,x-cx);
  if(radius<size*.055)return;
  const turn=(1.58+.53*k.flow)*Math.PI,points:{x:number;y:number;half:number}[]=[];
  // Logarithmic spiral: high angular velocity toward its core, but a
  // smoothly tapering mass-conserving tongue rather than a drawn circle.
  for(let i=0;i<=60;i++){
    const t=i/60,r=radius*Math.exp(-1.12*t),a=start+dir*turn*t;
    points.push({x:cx+r*Math.cos(a),y:cy+r*Math.sin(a),half:size*(.042+.046*k.volume)*(1-.82*t)*(.82+.18*Math.sin(Math.PI*t))});
  }
  const side=(i:number,d:number)=>{
    const p=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],v=Math.hypot(b.x-a.x,b.y-a.y)||1;
    return {x:p.x-d*(b.y-a.y)/v*p.half,y:p.y+d*(b.x-a.x)/v*p.half};
  };
  ctx.beginPath();let p=side(0,1);ctx.moveTo(p.x,p.y);
  for(let i=1;i<points.length;i++){p=side(i,1);ctx.lineTo(p.x,p.y);}
  for(let i=points.length-1;i>=0;i--){p=side(i,-1);ctx.lineTo(p.x,p.y);}
  ctx.closePath();ctx.fill();
  const tip=points[points.length-1];rounded(ctx,tip.x,tip.y,tip.half,tip.half,0);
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
  const g=glyphMask(text,font,size,slot===1||slot===4?.34:slot===2||slot===3?.69:.58,slot===5?.77:slot===2?.48:slot===4?.39:.33,slot===2||slot===3?.61:slot===5?.45:.38),{width:w,height:h}=g;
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
      // Phase-coherent travelling wave across the complete word. The
      // water body rises and falls, with upright strokes curving into
      // the crest rather than uniformly slanting as a font.
      const wave=(x-g.left)/size*3.48+.70,roll=.18*flow*Math.sin(wave)+.082*flow*Math.sin(wave-t*2.5);
      const surge=.17*flow*Math.cos(wave)*(t-.56)+.052*Math.sin(t*3.9+wave);
      return [x+size*surge*spread,y+size*roll];
    }
    if(slot===3){
      const skew=.26*flow*(t-.55)+.064*Math.sin(t*5.8+phase);
      const pinch=1-.28/tension*Math.exp(-Math.pow((t-.19)/.17,2))+.18*k.volume*Math.exp(-Math.pow((t-.72)/.25,2));
      return [q.cx+(x-q.cx-size*dir*skew)/pinch,y+size*.081*Math.sin(localX*4+t*2.7+phase)];
    }
    if(slot===4){
      const sag=spread*(.058*Math.cos(localX*5+phase)+.14*Math.pow(Math.max(0,t),2));
      const smear=1+.19*k.spread*Math.sin(t*3+phase);
      return [q.cx+(x-q.cx)/smear+size*.079*flow*Math.sin(t*3+phase),y-size*sag];
    }
    // Differential rotation, strongest toward the eye, not a rigid rotation.
    const r=Math.hypot(localX,localY),a=Math.atan2(localY,localX);
    const center=gs[Math.floor((gs.length-1)*.5)]?.cx??q.cx;
    const middle=Math.abs(q.cx-center)<size*.68;
    const swirl=flow*(middle?1.02:.54)*Math.exp(-Math.pow(r/(.48+.11*spread),2));
    const swell=1+.15*Math.exp(-Math.pow((r-.26)/.21,2))*(.55+k.volume*.9);
    const orbit=(q.cx-center)/Math.max(size,(g.width-size*.90)/2);
    return [q.cx+size*r*Math.cos(a+swirl)/swell+noise*size*.010,
      q.cy+size*r*Math.sin(a+swirl)/swell+size*.10*flow*Math.sin(orbit*2.65)];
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
    const root=Math.min(yy+size*.035,h-3),room=Math.min(size*.56*spread,yy*.90,size*.62);
    const r=size*(.036+.024*k.volume);
    if(slot===2&&room>size*.09&&(i===Math.floor(gs.length*.54)||gs.length>3&&i===0))crown(ctx,xx,root,1,room*(i===0?.76:1.0),r*1.30,shapeHash(i,61));
    if(slot===3&&room>size*.08&&(i===0||i===gs.length-1||shapeHash(i,77)>.35))splitJet(ctx,xx,root,dir,room*(.70+.28*shapeHash(i,12)),r*1.38,shapeHash(i,41),k.tension);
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
  if(slot===5&&gs.length){
    // Draw one free-surface recirculation below the central letters.
    // Find the actual wetted lowest stroke: no rigid emblem behind
    // the word; the spiral is a tongue of that very same liquid.
    const q=gs[Math.floor((gs.length-1)*.5)];
    let rootX=Math.round(q.cx),rootY=-1;
    for(let dx=-Math.round(size*.16);dx<=Math.round(size*.16);dx++){
      const px=Math.round(q.cx+dx);if(px<=3||px>=w-4)continue;
      let py=h-3;while(py>1&&p[(py*w+px)*4+3]<150)py--;
      if(py>rootY){rootX=px;rootY=py;}
    }
    if(rootY>1){
      rootY-=size*.014;
      const radius=size*(.28+.13*k.spread),cx=clamp(rootX+radius*.32,radius+3,w-radius-3);
      const cy=Math.min(h-radius*.91-3,rootY+radius*.96);
      vortexTongue(ctx,rootX,rootY,cx,cy,size,k,1);
    }
  }
  if(slot===4)cutHoles(warped,size,k,19);
  // Real surface tension rounds tips, unions and necks; keep perforated
  // sheet holes untouched. No change to the original or slot 12.
  return {...g,canvas:slot===1||slot===2||slot===3||slot===5?flowingContour(warped,size,k):warped};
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
    const film=slot===4?.34:slot===1?.58:slot===2?.38:slot===3?.33:slot===5?.40:.49;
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
    const opacity=clamp((slot===4?.48:slot===1?.67:.56)+depth*(slot===4?.18:.13)+(1-edge)*(slot===1||slot===4?.12:.13)+spec*.44+(.5-k.clarity)*.22,.35,1);
    const o=i*4;out[o]=linearToSrgb(outColor[0]);out[o+1]=linearToSrgb(outColor[1]);out[o+2]=linearToSrgb(outColor[2]);out[o+3]=Math.round(a*opacity);
  }
  ctx.putImageData(im,0,0);
  return {canvas,baseline:g.baseline,left:g.left,fontAscent:g.fontAscent,fontDescent:g.fontDescent};
}

