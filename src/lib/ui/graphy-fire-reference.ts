import type { FireRaster } from "./graphy-fire-renderer";
import { clamp, deformMask, glyphMask, insideDistance, pixelsOf, shapeHash, shapeNoise, type GlyphMask } from "./graphy-shape";
import { graphyParam, type GraphyVariantOptions } from "./graphy-variant-options";

type FlameMode=1|3|4|5|6;
type RGB=[number,number,number];
type Controls={height:number;flow:number;branch:number;heat:number;glow:number;turbulence:number};
type Stem={x:number;width:number;top:number;phase:number};
const smooth=(v:number)=>{const t=clamp(v);return t*t*(3-2*t);};
const mix=(x:number,y:number,t:number)=>x+(y-x)*t;
const colorMix=(a:RGB,b:RGB,t:number):RGB=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const WARM:readonly RGB[]=[[46,1,0],[137,9,1],[232,34,1],[255,100,6],[255,181,25],[255,236,139],[255,255,249]];
const BLUE:readonly RGB[]=[[24,5,57],[26,35,145],[28,105,245],[81,201,255],[183,243,255],[241,254,255],[255,255,255]];
function emission(stops:readonly RGB[],t:number):RGB{
  const z=clamp(t)*(stops.length-1),k=Math.min(stops.length-2,Math.floor(z));
  return colorMix(stops[k],stops[k+1],smooth(z-k));
}
function create(w:number,h:number){
  const c=document.createElement("canvas");c.width=w;c.height=h;
  const ctx=c.getContext("2d",{willReadFrequently:true});if(!ctx)throw new Error("Canvas indisponível.");
  return {c,ctx};
}
function controls(options?:GraphyVariantOptions):Controls{
  return {height:graphyParam(options,"height"),flow:graphyParam(options,"flow"),branch:graphyParam(options,"branching"),
    heat:graphyParam(options,"heat"),glow:graphyParam(options,"glow"),turbulence:graphyParam(options,"turbulence")};
}
/** Detect real letter widths and upper contours (including punctuation and
 * font metrics); this is a field constraint, never a collection of pasted
 * flames. Only an actually painted stroke is a fuel source. */
function stemsOf(g:GlyphMask,text:string,font:string):Stem[]{
  const ctx=g.canvas.getContext("2d")!;ctx.font=font;
  let prefix="";const result:Stem[]=[];
  for(const ch of Array.from(text||"Texto")){
    const start=ctx.measureText(prefix).width;prefix+=ch;
    const width=ctx.measureText(prefix).width-start;
    if(width<.5||/\s/u.test(ch))continue;
    const ascent=ctx.measureText(ch).actualBoundingBoxAscent||g.ascent;
    result.push({x:g.left+start+width*.5,width,top:g.baseline-ascent,phase:shapeHash(result.length+7,91)*Math.PI*2});
  }
  return result;
}
function nearestStems(stems:Stem[],width:number):Stem[]{
  const result:Stem[]=[];let i=0;
  for(let x=0;x<width;x++){
    while(i+1<stems.length&&Math.abs(x-stems[i+1].x)<Math.abs(x-stems[i].x))i++;
    result.push(stems[i]);
  }
  return result;
}
/** Sculpt the upper strokes into continuous fuel. Vertical transport is
 * monotonic, so the letter's lower topology and counters remain intact.
 * Each regime has a different flow geometry, not a recoloured flame stamp. */
function sculpt(g:GlyphMask,text:string,font:string,size:number,mode:FlameMode,k:Controls,stems:Stem[]){
  const ctx=g.canvas.getContext("2d")!;
  ctx.font=font;ctx.textBaseline="alphabetic";ctx.lineJoin="round";ctx.lineCap="round";ctx.strokeStyle="#fff";
  ctx.lineWidth=size*(mode===4?.085:mode===1?.048:mode===5?.022:.038);ctx.strokeText(text||"Texto",g.left,g.baseline);
  const {width:w,baseline,ascent}=g,top=baseline-ascent,hinge=top+ascent*.56;
  const height=.62+.76*k.height,flow=.38+1.24*k.flow,noise=.35+1.30*k.turbulence;
  const nearest=nearestStems(stems,w),lift=new Float32Array(w);
  for(let x=0;x<w;x++){
    const s=nearest[x],u=(x-g.left)/size,local=s?(x-s.x)/Math.max(1,s.width*.5):0;
    const broad=shapeNoise(u*2.9+12,7),fine=shapeNoise(u*(5+8*k.branch)+2,3.9);
    // Candle has a smooth laminar envelope; jet converges at the limb; wind
    // stretches the upper body; outline and curl keep separate flame roots.
    let rise=0;
    switch(mode){
      case 1: {
        // A single asymmetric laminar envelope emerges from each letter's
        // fuel, with independently varying length and shoulder width. Broad
        // shoulders taper smoothly instead of producing a row of sharp peaks.
        const phase=s?.phase??0,shift=.23*Math.sin(phase),round=Math.max(0,1-Math.pow((local-shift)*.81,2));
        const individual=.14+.33*(.5+.5*Math.cos(phase));
        rise=.025+individual*Math.pow(round,1.10)*(.78+.22*broad)+.042*fine;
        break;
      }
      case 3:rise=.12+.40*Math.pow(broad,1.3)+.16*fine;break;
      case 4:rise=.075+.22*broad+.13*fine;break;
      case 5:rise=.17+.64*Math.pow(broad,.83)+.13*fine;break;
      case 6:rise=.105+.36*broad+.14*Math.pow(fine,1.3);break;
    }
    lift[x]=size*height*rise;
  }
  return deformMask(g.canvas,(x,y)=>{
    const u=(x-g.left)/size,v=(baseline-y)/size;
    const air=smooth((hinge-y)/(Math.max(1,ascent*.44)+size*.70)),upper=smooth((baseline-y)/(size*.70));
    let dx=0,dy=0;
    switch(mode){
      case 1: {
        const stem=nearest[clamp(Math.round(x),0,w-1)],phase=stem?.phase??0;
        const lean=.13*Math.sin(phase);
        dx=size*flow*(.046*Math.sin(v*6+u*3.7)+.017*Math.sin(v*12-u*5))*(.55+.45*upper)-size*lean*air*air;
        dy=size*.026*noise*Math.sin(u*8+v*5);
        break;
      }
      case 3:
        dx=-size*flow*(.19*v+.16*air+.045*Math.sin(v*8+u*4.5));
        dy=size*.065*noise*Math.sin(u*6+v*3)*upper;
        break;
      case 4:
        dx=size*noise*(.046*Math.sin(v*8+u*3)+.029*Math.sin(v*15-u*6));
        dy=size*.041*noise*Math.sin(u*11+v*8)*upper;
        break;
      case 5: {
        const stem=nearest[clamp(Math.round(x),0,w-1)],c=stem?.x??x;
        dx=(x-c)*air*.24+size*.038*flow*Math.sin(v*6+u*4);
        dy=size*.028*noise*Math.sin(u*9+v*4);
        break;
      }
      case 6:
        dx=size*flow*(.051*Math.sin(v*8+u*3.5)+.030*noise*Math.sin(v*16-u*4))*(.5+.5*upper);
        dy=size*.045*noise*Math.sin(u*6+v*9);
        break;
    }
    const sx=x+dx,yy=y+dy;
    if(yy>=hinge)return [sx,yy];
    const l=lift[clamp(Math.round(sx),0,w-1)];
    let lo=yy,hi=yy+l;
    for(let i=0;i<10;i++){
      const mid=(lo+hi)*.5,n=smooth((hinge-mid)/Math.max(1,hinge-top));
      if(mid-l*n<yy)lo=mid;else hi=mid;
    }
    return [sx,(lo+hi)*.5];
  });
}
function fieldSample(field:Float32Array,w:number,h:number,x:number,y:number){
  if(x<0||y<0||x>=w-1||y>=h-1)return 0;
  const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,i=iy*w+ix;
  return mix(mix(field[i],field[i+1],fx),mix(field[i+w],field[i+w+1],fx),fy);
}
/** Low-overhead, art-directed buoyant advection. The whole glyph supplies heat.
 * The row pass transports density and temperature in coherent flow; it is
 * not a full fluid/combustion simulation. Local vorticity and mixing alter
 * actual silhouette alpha and the internal luminous filament field. */
function transport(g:GlyphMask,a:Uint8ClampedArray,d:Float32Array,size:number,mode:FlameMode,k:Controls,stems:Stem[]){
  const {width:w,height:h,baseline}=g,n=w*h;
  const heat=new Float32Array(n),density=new Float32Array(n),nearest=nearestStems(stems,w);
  const flow=.32+1.36*k.flow,noise=.30+1.4*k.turbulence,rise=.64+.72*k.height,branches=.55+.9*k.branch;
  for(let y=h-2;y>0;y--)for(let x=1;x<w-1;x++){
    const i=y*w+x,raw=a[i*4+3]/255,depth=d[i]/size;
    const u=(x-g.left)/size,v=(baseline-y)/size,air=smooth((v-.60)/.82);
    const n0=shapeNoise(u*3.8+Math.sin(v*3.2)*.5,v*2.4);
    const n1=shapeNoise(u*9.2+v*.68,v*5.4),n2=shapeNoise(u*15+Math.sin(v*5.2)*1.7,v*8.1);
    let dx=0,loss=0,spread=0,ink=raw;
    switch(mode){
      case 1: { // laminar, weak asymmetric drift and unequal soot envelopes
        const stem=nearest[x],phase=stem?.phase??0;
        const local=stem?(x-stem.x)/Math.max(1,stem.width*.50):0;
        dx=flow*((n0-.5)*.71+Math.sin(v*4.2+phase)*.34)+local*.14*air;
        loss=(1.61+.65*(.5+.5*Math.sin(phase))+1.26*Math.pow(n0,2.2)+.16*n1*noise)/rise;
        spread=.19;
        break;
      }
      case 3: // convective sheet blown sideways, coherent anisotropic eddies
        dx=-flow*(.81+.55*air)+(n0-.5)*1.43*noise+(n1-.5)*.50;
        loss=(.72+1.85*Math.pow(n1,2.4)*branches)/rise;
        spread=.09;
        break;
      case 4: // burning thin boundary and transparent central fuel-free space
        ink*=1-smooth((depth-.018)/.035);
        dx=(n0-.5)*1.05*flow+(n1-.5)*.78*noise;
        loss=(1.23+1.90*Math.pow(n2,2.25)*branches)/rise;
        spread=.12;
        break;
      case 5: { // converging, fast flame jet with a hot narrow reaction zone
        const stem=nearest[x],center=stem?.x??x;
        dx=(x-center)/Math.max(size*.1,stem?.width??size)*.69*air+(n0-.5)*.76*flow+(n1-.5)*.44*noise;
        loss=(.56+1.69*Math.pow(n1,2.2)*branches)/rise;
        spread=.07;
        break;
      }
      case 6: // rolling turbulent flow with strong coherent curvature
        dx=flow*(1.11*Math.sin(v*4.8+u*4.2)+(n0-.5)*1.28)+(n1-.5)*1.03*noise;
        loss=(.76+1.80*Math.pow(n1,2.5)*branches)/rise;
        spread=.16;
        break;
    }
    const bx=clamp(x+dx,1,w-2),ix=Math.floor(bx),f=bx-ix,j=(y+1)*w+ix;
    const H=mix(heat[j],heat[j+1],f),D=mix(density[j],density[j+1],f);
    const diffH=(heat[j-1]+heat[j+1])*.5,diffD=(density[j-1]+density[j+1])*.5;
    const carried=Math.max(0,mix(H,diffH,spread)-loss/size);
    // Density spreads a little farther than temperature so the outer plume
    // can cool to red/transparent before it falls off completely.
    const carriedDensity=Math.max(0,mix(D,diffD,spread+.025)-(loss*.72+.15)/size);
    heat[i]=Math.max(carried,ink*(.86+.14*n1));
    density[i]=Math.max(carriedDensity,ink);
  }
  return {heat,density,nearest};
}
/** Inverse rotation around each upper plume carves a genuine hook-shaped
 * return into the heat field. Rotation fades radially and toward the fuel
 * body, so it cannot detach the bottom of a letter. */
function curlCoordinate(x:number,y:number,s:Stem|undefined,size:number,k:Controls):[number,number]{
  if(!s)return [x,y];
  const dir=Math.sin(s.phase)>.0?1:-1,cx=s.x+dir*s.width*.16,cy=s.top-size*(.26+.06*k.height);
  const dx=x-cx,dy=y-cy,r=Math.hypot(dx,dy),radius=size*(.36+.24*k.height);
  const spin=(1-smooth(r/radius))*smooth((s.top+size*.10-y)/(size*.29))*dir*(1.7+1.45*k.flow);
  const sn=Math.sin(spin),cs=Math.cos(spin);
  return [cx+dx*cs-dy*sn,cy+dx*sn+dy*cs];
}
function shade(g:GlyphMask,shape:HTMLCanvasElement,size:number,mode:FlameMode,k:Controls,stems:Stem[]){
  const w=g.width,h=g.height,a=pixelsOf(shape),d=insideDistance(a,w,h);
  const {heat,density,nearest}=transport(g,a,d,size,mode,k,stems);
  const {c,ctx}=create(w,h),im=ctx.createImageData(w,h),out=im.data;
  const variation=.48+.92*k.turbulence;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=y*w+x,raw=a[i*4+3]/255,depth=d[i]/size;
    const [sx,sy]=mode===6?curlCoordinate(x,y,nearest[x],size,k):[x,y];
    const H=mode===6?fieldSample(heat,w,h,sx,sy):heat[i],D=mode===6?fieldSample(density,w,h,sx,sy):density[i];
    if(D<.014&&raw<.01)continue;
    const u=(sx-g.left)/size,v=(g.baseline-sy)/size;
    const air=smooth((v-.64)/.94),core=smooth(depth/.070);
    const low=shapeNoise(u*4.4+Math.sin(v*4.1)*.56,v*3.5);
    const flow=mode===3?u-v*.98:mode===5?u+Math.sin(v*2.9)*.10:u+Math.sin(v*5.1+u*2)*.11;
    const filament=shapeNoise(flow*17.2+low*1.8,v*3.8)*.62+
      shapeNoise(flow*41.7+low*3.8,v*10.8)*.27+shapeNoise(flow*79.1+low*5.1,v*18.2)*.11;
    const thin=shapeNoise(flow*7.5+low*1.2,v*2.8);
    let t=0,opacity=0;
    switch(mode){
      case 1: {
        // Smooth laminar mantle. Inner soot glows yellow-white and the cool
        // outer envelope fades red; the base has a subtle cool reaction zone.
        const lens=smooth((H-.065)/.76);
        t=.035+.70*lens+.13*core*(1-air)+.10*(thin-.5)*variation;
        opacity=smooth((D-.043)/.49)*(.75+.17*low);
        opacity=Math.max(opacity,raw*(.62+.31*core));
        break;
      }
      case 3:
        t=.075+.73*H*(.76+.24*filament)+.23*core*(1-air)+.15*(filament-.5)*variation;
        opacity=Math.max(raw*.79,smooth((D-.042)/.42)*(.43+.54*filament));
        if(raw<.05&&air>.2)opacity*=.75+.22*filament;
        break;
      case 4: {
        const hollow=smooth((depth-.022)/.036);
        // Hollow is an alpha operation, not a black fill. The thin flaming
        // mantle spills both ways around its changing physical contour.
        const edge=(1-hollow)*raw;
        const residue=(1-hollow*.985);
        const rim=Math.exp(-Math.pow((depth-.018)/.018,2));
        t=.08+.62*H+.16*rim+.17*filament*variation;
        opacity=Math.max(edge*.83,smooth((D-.03)/.32)*(.52+.48*filament))*residue;
        break;
      }
      case 5: {
        const axis=smooth((H-.28)/.66),jet=smooth((depth-.009)/.046);
        // No periodic "shock diamonds" or decorative stripes, just a bright
        // narrow inner cone and a continuously cooled outer reaction zone.
        t=.08+.65*axis+.24*jet*(1-air)+.13*(filament-.5)*variation;
        opacity=Math.max(raw*(.65+.30*jet),smooth((D-.045)/.42)*(.69+.27*filament));
        break;
      }
      case 6: {
        const fold=shapeNoise(flow*11+low*2.7,v*5.1);
        t=.10+.64*H*(.69+.31*fold)+.20*core*(1-air)+.23*(filament-.5)*variation;
        opacity=Math.max(raw*.73,smooth((D-.04)/.42)*(.46+.52*filament));
        // Vorticity leaves a physically visible return and cool interior;
        // soften the original mask only above the hot glyph body.
        if(air>.1)opacity*=.83+.17*low;
        const anchored=smooth((y-(g.baseline-g.ascent*.76))/(size*.25));
        opacity*=1-anchored*(1-raw)*.79;
        t+=.21*raw*core*(.55+.45*anchored);
        break;
      }
    }
    t=clamp(t+(k.heat-.5)*.49);
    let col=emission(WARM,t);
    if(mode===1||mode===5){
      const basal=(1-smooth((v+.025)/(mode===5?.30:.175)))*(mode===5?.65:.88*(1-.74*core));
      const narrow=mode===5?smooth((H-.53)/.42)*smooth((v-.15)/.21)*(1-smooth((v-.80)/.52))*.52:0;
      col=colorMix(col,emission(BLUE,clamp(mode===1?.16+.48*t:.19+.70*t)),clamp(basal+narrow));
    }
    // Slight correlated brightness variation is real volumetric structure;
    // the alpha silhouette remains transparent rather than a painted block.
    const grain=(shapeHash(x,y)-.5)*3.6;
    const topFade=smooth(y/(Math.max(4,size*.16)))*smooth(x/(Math.max(4,size*.12)))*smooth((w-1-x)/Math.max(4,size*.12));
    const q=i*4;out[q]=clamp(col[0]+grain,0,255);out[q+1]=clamp(col[1]+grain,0,255);out[q+2]=clamp(col[2]+grain,0,255);
    out[q+3]=255*clamp(opacity*topFade);
  }
  ctx.putImageData(im,0,0);
  const final=create(w,h),glow=create(w,h);
  glow.ctx.drawImage(c,0,0);glow.ctx.globalCompositeOperation="source-in";glow.ctx.fillStyle="#fb3903";glow.ctx.fillRect(0,0,w,h);
  if(k.glow>0){
    final.ctx.save();final.ctx.globalAlpha=clamp(k.glow*(mode===4?.75:.88));
    final.ctx.filter="blur("+Math.max(1,size*(mode===1?.052:.065))+"px)";
    final.ctx.drawImage(glow.c,0,0);final.ctx.restore();
    final.ctx.save();final.ctx.globalAlpha=k.glow*.48;
    final.ctx.filter="blur("+Math.max(1,size*.012)+"px)";
    final.ctx.drawImage(c,0,0);final.ctx.restore();
  }
  final.ctx.drawImage(c,0,0);return final.c;
}
/** The five researched replacements affect only new FIRE IDs. Fogueira
 * turbulenta (~8), historical studies and the other fire families still go
 * through their original revision unchanged. */
export function renderReferenceFire(base:FireRaster,mode:FlameMode,size:number,text:string,font:string,options?:GraphyVariantOptions):FireRaster{
  const k=controls(options);
  const plume=(mode===5?1.53:mode===3?1.42:mode===6?1.46:mode===4?1.15:1.20)*(.84+.32*k.height);
  const side=mode===3?1.0+k.flow*.85:.50;
  const g=glyphMask(text,font,size,plume,.30,side),stems=stemsOf(g,text,font);
  if(!stems.length)return base;
  const shape=sculpt(g,text,font,size,mode,k,stems);
  return {...base,canvas:shade(g,shape,size,mode,k,stems),baseline:g.baseline,left:g.left,fontAscent:g.fontAscent,fontDescent:g.fontDescent};
}
