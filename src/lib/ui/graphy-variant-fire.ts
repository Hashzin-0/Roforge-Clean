import type { FireRaster } from "./graphy-fire-renderer";
import { renderReferenceFire } from "./graphy-fire-reference";
import { sculptFlameGlyph } from "./graphy-flame-shape";
import { clamp, deformMask, glyphMask, insideDistance, pixelsOf, shapeHash, shapeNoise, topAt, type GlyphMask } from "./graphy-shape";
import { smooth, type VariantSlot } from "./graphy-variant-kernel";
import { graphyParam, type GraphyVariantOptions } from "./graphy-variant-options";
type FireControls={height:number;flow:number;branching:number;heat:number;glow:number;turbulence:number};

type RGB = [number,number,number];
type GasFamily = "fire"|"fireIllustrated"|"fireNeon"|"fireTorch"|"fireBlue";
type RockFamily = "fireEmbers"|"fireLava"|"volcano";
type Glyph = {left:number; width:number; i:number};
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const lerp=(a:RGB,b:RGB,t:number):RGB=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const warm:RGB[]=[[94,5,1],[202,23,2],[255,88,3],[255,189,26],[255,250,214],[255,255,249]];
const blue:RGB[]=[[5,15,74],[12,45,198],[11,119,248],[72,202,255],[171,248,255],[249,255,255]];
const neon:RGB[]=[[104,7,65],[238,8,68],[255,53,9],[255,144,19],[255,226,109],[255,255,244]];
const palette=(stops:RGB[],n:number)=>{const t=clamp(n)*(stops.length-1),i=Math.min(stops.length-2,Math.floor(t));return lerp(stops[i],stops[i+1],smooth(t-i));};

function canvas(w:number,h:number) {
  const c=document.createElement("canvas");c.width=w;c.height=h;
  const ctx=c.getContext("2d",{willReadFrequently:true});
  if(!ctx)throw new Error("Canvas indisponível.");
  return {c,ctx};
}
function letters(g:GlyphMask,text:string,font:string):Glyph[] {
  const ctx=g.canvas.getContext("2d")!;ctx.font=font;
  const result:Glyph[]=[];let prefix="";
  for(const ch of Array.from(text||"Texto")){
    const before=ctx.measureText(prefix).width;prefix+=ch;
    const width=ctx.measureText(prefix).width-before;
    if(!/\s/u.test(ch)&&width>0)result.push({left:g.left+before,width,i:result.length});
  }
  return result;
}
function thickGlyph(g:GlyphMask,text:string,font:string,size:number,weight:number){
  const ctx=g.canvas.getContext("2d")!;ctx.font=font;ctx.textBaseline="alphabetic";ctx.strokeStyle="#fff";
  ctx.lineWidth=weight*size;ctx.lineJoin="round";ctx.lineCap="round";ctx.strokeText(text||"Texto",g.left,g.baseline);
}
function topRoot(a:Uint8ClampedArray,w:number,h:number,guess:number,radius:number):[number,number]|null {
  let bestX=-1,bestY=h,best=Infinity;
  for(let x=Math.max(1,Math.floor(guess-radius));x<=Math.min(w-2,Math.ceil(guess+radius));x++){
    const y=topAt(a,w,h,x);
    // Prefer a connected stroke at, or just next to, its actual top.
    const score=Math.abs(guess-x)+.11*y;
    if(y<h&&score<best){best=score;bestX=x;bestY=y;}
  }
  return bestX<0?null:[bestX,bestY];
}
/** Continuous laminar flame rooted in the stroke, with a wide, round belly
 * and an asymmetric taper; all controls lie on the same closed surface. */
function laminar(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,h:number,s:number){
  ctx.beginPath();ctx.moveTo(x-r,y+h*.12);
  ctx.bezierCurveTo(x-r*1.36,y-h*.22,x+s*.14-r*.56,y-h*.47,x+s*.73-r*.13,y-h*.77);
  ctx.bezierCurveTo(x+s-r*.045,y-h*.91,x+s+r*.05,y-h*.99,x+s+r*.085,y-h*.99);
  ctx.bezierCurveTo(x+s+r*.25,y-h*.80,x+s*.42+r*.56,y-h*.51,x+r*.99,y-h*.28);
  ctx.bezierCurveTo(x+r*1.22,y-h*.07,x+r*.96,y+h*.04,x+r,y+h*.12);
  ctx.bezierCurveTo(x+r*.38,y+h*.18,x-r*.46,y+h*.17,x-r,y+h*.12);ctx.fill();
}
/** Hook curls back into a concavity in the plume. Not an oval/teardrop stamp. */
function hook(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,h:number,dir:number,lean:number){
  ctx.save();ctx.translate(x,y);ctx.scale(dir,1);
  ctx.beginPath();ctx.moveTo(-r*.82,h*.10);
  ctx.bezierCurveTo(-r*.88,-h*.19,r*.12,-h*.60,lean,-h);
  ctx.bezierCurveTo(lean+r*.35,-h*.72,r*.59,-h*.53,r*.10,-h*.48);
  ctx.bezierCurveTo(-r*.28,-h*.44,r*.40,-h*.27,r*.80,-h*.49);
  ctx.bezierCurveTo(r*1.10,-h*.15,r*.93,h*.01,r*.70,h*.13);
  ctx.closePath();ctx.fill();ctx.restore();
}
/** A long flame sheet, pulled from the upper stroke by a lateral wind.
 * Its thin return folds underneath the ascending branch. */
function ribbon(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,h:number,lean:number){
  ctx.beginPath();ctx.moveTo(x-r,y+h*.11);
  ctx.bezierCurveTo(x-r*.15,y-h*.27,x+lean*.5-r*.5,y-h*.37,x+lean,y-h);
  ctx.bezierCurveTo(x+lean*.92,y-h*.66,x+lean*.48+r*.8,y-h*.40,x+r*.74,y-h*.32);
  ctx.bezierCurveTo(x+lean*.28+r*.35,y-h*.20,x-r*.07,y-h*.13,x+r,y+h*.12);
  ctx.closePath();ctx.fill();
}
/** Narrow, rising torch with a wider root and a sharply converging tip. */
function jet(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,h:number,bend:number){
  ctx.beginPath();ctx.moveTo(x-r,y+h*.13);
  ctx.bezierCurveTo(x-r*1.23,y-h*.13,x+bend*.24-r*.54,y-h*.38,x+bend*.63-r*.18,y-h*.69);
  ctx.bezierCurveTo(x+bend-r*.02,y-h*.91,x+bend+r*.03,y-h*.96,x+bend+r*.09,y-h);
  ctx.bezierCurveTo(x+bend*.75+r*.30,y-h*.68,x+r*1.12,y-h*.23,x+r,y+h*.13);
  ctx.closePath();ctx.fill();
}

function gasShape(g:GlyphMask,gs:Glyph[],text:string,font:string,size:number,slot:VariantSlot,family:GasFamily,cfg:FireControls){
  const rise=.55+.90*cfg.height,wind=.25+1.50*cfg.flow,eddy=.25+1.50*cfg.turbulence;
  const w=g.width,h=g.height,top=g.baseline-g.ascent;
  // Typography is rebuilt in every variant. In particular, an outline with a
  // transparent middle is a different letterform, not an inside colour ramp.
  thickGlyph(g,text,font,size,slot===4?.10:slot===1?.048:slot===5?.012:.035);
  if(slot===2)return sculptFlameGlyph(g,size,(family==="fireTorch"?1.14:1.00)*rise*(.75+.5*cfg.branching));
  const source=deformMask(g.canvas,(x,y)=>{
    const u=(x-g.left)/size,v=(g.baseline-y)/size;
    const hi=clamp((top+g.ascent*.54-y)/(g.ascent*.54));
    switch(slot){
      case 1:return [x+size*(.052*wind*Math.sin(u*6+v*4)+.017*eddy*Math.sin(u*12-v*5))*(.44+.56*hi),
        y+size*(.064*Math.sin(u*4.3)+.031*Math.cos(u*8.4+v*6))*(.23+.77*hi)];
      case 3:return [x-size*(.23*wind*v+.045*eddy*Math.sin(v*7+u*3.9)),y+size*.039*Math.sin(u*5.3+v*4)];
      case 4:return [x+size*.036*wind*Math.sin(v*6.3+u*2.9),y+size*.038*Math.sin(u*6+v*3.2)];
      case 5:return [x+size*(.045*wind*Math.sin(u*8+v*4)+.020*eddy*Math.sin(u*11-v*6)),
        y+size*(.084*hi*hi+(.02+.07*hi)*Math.sin(u*8+v*5))];
      case 6:return [x+size*(.072*wind*Math.sin(v*8.1+u*3.6)+.029*eddy*Math.cos(v*15-u*7)),y+size*.028*Math.sin(u*10+v*8)];
      default:return [x,y];
    }
  });
  const {c,ctx}=canvas(w,h);ctx.drawImage(source,0,0);ctx.fillStyle="#fff";
  const a=pixelsOf(source);
  for(const letter of gs){
    const {left,width,i}=letter;
    if(width<size*.12)continue;
    const rnd=shapeHash(i+slot*20,39),other=shapeHash(i+slot*27,73);
    const at=(portion:number)=>topRoot(a,w,h,left+width*portion,width*.27);
    if(slot===1){
      // One continuous candle-like plume per major stem. Its geometry has
      // depth at the root; it is not applied to floating letter gaps.
      const root=at(.25+.50*rnd);
      if(root)laminar(ctx,...root,Math.max(size*.07,width*.22),size*(.46+.43*rnd)*rise,size*(other-.5)*.34*wind);
      if(cfg.branching>.72){const aux=at(rnd>.5?.12:.88);if(aux)laminar(ctx,...aux,width*.115,size*.28*rise,size*(other-.5)*.12*wind);}
    }else if(slot===3){
      const root=at(.36+.23*rnd),second=at(.12+.17*other);
      if(root)ribbon(ctx,...root,width*.31,size*(.38+.31*rnd)*rise,size*(.33+.34*other)*wind);
      if(second&&cfg.branching>.24)ribbon(ctx,...second,width*.13,size*(.17+.23*other)*rise,size*.25*wind);
    }else if(slot===4){
      const root=at(.45+.20*rnd);
      if(root)hook(ctx,...root,width*.27,size*(.36+.34*rnd)*rise,rnd>.5?1:-1,width*.28*wind);
      const second=at(rnd>.5?.12:.87);
      if(second&&cfg.branching>.24)hook(ctx,...second,width*.15,size*.23*rise,rnd>.5?-1:1,width*.13*wind);
    }else if(slot===5){
      // Thin, individual flow-converging jets: distinct roots track actual
      // contours, and the taper never turns into rounded smoke puffs.
      const n=Math.max(1,(width>size*.65?2:1)+(cfg.branching>.75?1:cfg.branching<.25?-1:0));
      for(let k=0;k<n;k++){
        const j=shapeHash(i*9+k,slot*72),root=at((k+.40+.20*j)/n);
        if(root)jet(ctx,...root,Math.max(size*.052,width*.20/n+.025*size),size*(.45+.56*j)*rise,size*(j-.5)*.26*wind);
      }
    }else if(slot===6){
      const dir=rnd>.5?1:-1,root=at(.47),second=at(dir>0?.13:.87);
      if(root)hook(ctx,...root,width*.39,size*(.48+.39*other)*rise,dir,width*.35*wind);
      if(second&&cfg.branching>.24)hook(ctx,...second,width*.20,size*(.24+.24*rnd)*rise,-dir,width*.23*wind);
      // Draw a scooped branch directly out of the outer shoulder. It leaves
      // actual transparent concavities (the result cannot be made by scaling
      // the first candle shape).
      if(root){
        ctx.save();ctx.globalCompositeOperation="destination-out";
        const x=root[0]+dir*width*.24,y=root[1]-size*.055;
        ctx.beginPath();ctx.moveTo(x+dir*width*.19,y-size*.13);
        ctx.bezierCurveTo(x-dir*width*.16,y-size*.13,x-dir*width*.20,y+size*.065,x+dir*width*.09,y+size*.12);
        ctx.bezierCurveTo(x-dir*width*.03,y+size*.045,x+dir*width*.12,y-size*.045,x+dir*width*.19,y-size*.13);
        ctx.closePath();ctx.fill();ctx.restore();
      }
    }
  }
  return c;
}

/** Coherent upward advection with small buoyant curls. The glyph feeds heat;
 * a plume is synthesized on the same continuous field rather than stamped
 * above it. Only the turbulent fire variant needs this additional pass. */
function turbulentHeat(a:Uint8ClampedArray,w:number,h:number,size:number,cfg:FireControls){
  const wind=.25+1.50*cfg.flow,eddy=.25+1.50*cfg.turbulence;
  const heat=new Float32Array(w*h);
  for(let y=h-2;y>=1;y--)for(let x=1;x<w-1;x++){
    const i=y*w+x,u=x/size,v=y/size;
    const n=shapeNoise(u*4.2+Math.sin(v*3.2)*.4,v*2.9);
    const curl=shapeNoise(u*8+v*.72,v*4.6)-.5;
    const dx=clamp(x+1.55*wind*(n-.5)+1.01*eddy*curl,1,w-2),ix=Math.floor(dx),f=dx-ix,j=(y+1)*w+ix;
    const rise=(heat[j]*(1-f)+heat[j+1]*f)*.92+(heat[j-1]+heat[j+1])*.04;
    const loss=(.4+3.6*Math.pow(shapeNoise(u*(3+6*cfg.branching)+n*.7,v*2.2),3))/size;
    heat[i]=Math.max(a[i*4+3]/255,Math.max(0,rise-loss));
  }
  return heat;
}
function renderGas(g:GlyphMask,shape:HTMLCanvasElement,size:number,slot:VariantSlot,id:GasFamily,cfg:FireControls){
  const w=shape.width,h=shape.height,a=pixelsOf(shape),dist=insideDistance(a,w,h),heat=slot===2?turbulentHeat(a,w,h,size,cfg):null;
  const {c,ctx}=canvas(w,h),im=ctx.createImageData(w,h),out=im.data;
  const cold=id==="fireBlue",ink=id==="fireIllustrated",luminous=id==="fireNeon",torch=id==="fireTorch";
  const colors=cold?blue:luminous?neon:warm;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=y*w+x,k=i*4,raw=a[k+3]/255,temp=heat?.[i]??0;
    if(raw<.007&&temp<.022)continue;
    const d=dist[i]/size,u=(x-g.left)/size,v=(g.baseline-y)/size;
    const core=smooth(d/.075),wall=smooth(d/.014),air=smooth((v-.65)/.86);
    const directional=shapeNoise(u*19+Math.sin(v*5.2+u*3)*1.4,v*4)*.72+
      shapeNoise(u*45+Math.sin(v*12)*2,v*8)*.28;
    let t=.28,opacity=raw,lip=0;
    switch(slot){
      case 1:{
        // Laminar lens: hot luminous belly, cool translucent sheath, dark
        // narrow basal cone (the equivalent of a wick shadow).
        const base=smooth((v-.025)/.22),bell=smooth(d/.041);
        t=.14+.57*bell*(.59+.41*base)-.07*air+.08*directional+.10*Math.pow(bell,4)*smooth((v-.57)/.35);
        if(v<.18)t-=.16*(1-base);
        opacity*=.35+.65*smooth(d/.021);
        break;
      }
      case 2:{
        // Turbulent high-frequency combustion: stretched filaments versus
        // cool dilute smoke in the outer open space.
        t=.12+.60*Math.max(temp,raw)*(.65+.35*directional)+.25*core*(1-air);
        opacity=Math.max(raw*(.80+.20*wall),smooth((temp-.045)/.50)*(.45+.53*directional)*smooth(y/(size*.5)));
        t+=raw*.17*directional;
        break;
      }
      case 3:{
        const sheet=shapeNoise(u*8+v*4.8,v*1.9),fold=.5+.5*Math.sin(u*17+v*16+sheet*5);
        t=.13+.46*wall+.34*Math.pow(fold,4)-.13*air;
        opacity*=.60+.40*wall;
        break;
      }
      case 4:{
        // Negative-space flames: carve away the actual interior of wide
        // strokes, leaving a thin, luminous flame filament and empty glyph
        // core. Counters remain real alpha holes in the export.
        const hollow=smooth((d-.040)/.026);
        opacity*=1-.99*hollow;
        lip=Math.exp(-Math.pow((d-.023)/.012,2));
        t=.19+.74*lip+.12*directional;
        break;
      }
      case 5:{
        // Converging jet: white axial core, narrow opposing cool envelope.
        const axial=smooth(d/.035),shock=Math.pow(.5+.5*Math.sin(v*23+u*5),5);
        t=.12+.58*axial+.25*shock*axial-.11*air;
        opacity*=.25+.75*smooth(d/.023);
        break;
      }
      case 6:{
        const fold=shapeNoise(u*13+v*4.4+Math.sin(v*11)*1.2,v*8);
        const curl=.5+.5*Math.sin(u*16+v*8.3+fold*6);
        t=.13+.34*wall+.39*Math.pow(curl,2.6)+.10*directional;
        opacity*=.75+.25*wall;
        break;
      }
    }
    t=clamp(t+(cfg.heat-.5)*.60+(directional-.5)*(cfg.turbulence-.5)*.28);
    let col=palette(colors,t);
    if(torch){
      // Flame coloration follows real gas regimes instead of a global tint.
      const bottom=(1-smooth((v+.015)/.19))*(slot===5?.95:.75);
      col=lerp(col,palette(blue,clamp(t*.76+.14)),bottom);
    }
    if(ink){
      // Engraved outer edges, directional hatching, hard return fold.
      const edge=1-smooth(d/.018);
      col=palette([[87,7,2],[175,18,3],[235,40,8],[255,121,13],[255,204,60],[255,242,140]],t*.82+.08);
      const cut=Math.pow(.5+.5*Math.sin(u*(slot===3?35:23)-v*(slot===6?28:18)+directional*3),10);
      col=lerp(col,[92,10,3],edge*.83+cut*(1-edge)*.24);
      const inlay=Math.exp(-Math.pow((d-.020)/.006,2));
      col=lerp(col,[255,221,93],inlay*.66);
      opacity=Math.min(1,opacity*(slot===4?1:1.30));
    }else if(luminous){
      const rim=Math.exp(-Math.pow((d-.022)/.017,2));
      col=lerp(col,[255,245,188],rim*.44+lip*.15);
    }
    const grain=(shapeHash(x,y)-.5)*(ink?3:5);
    out[k]=clamp(col[0]+grain,0,255);out[k+1]=clamp(col[1]+grain,0,255);out[k+2]=clamp(col[2]+grain,0,255);out[k+3]=255*clamp(opacity);
  }
  ctx.putImageData(im,0,0);
  const final=canvas(w,h);
  if(!ink){
    const color=cold?"#096eff":luminous?"#ff0f50":"#ff4004";
    const glow=canvas(w,h);glow.ctx.drawImage(c,0,0);glow.ctx.globalCompositeOperation="source-in";glow.ctx.fillStyle=color;glow.ctx.fillRect(0,0,w,h);
    final.ctx.save();final.ctx.globalAlpha=clamp((luminous?.72:slot===4?.31:.47)*cfg.glow*2);
    final.ctx.filter="blur("+Math.max(1,size*(luminous?.07:.045))+"px)";final.ctx.drawImage(glow.c,0,0);final.ctx.restore();
    if(slot===2||slot===5||luminous){
      final.ctx.save();final.ctx.globalAlpha=.42*cfg.glow*2;final.ctx.filter="blur("+Math.max(1,size*.012)+"px)";final.ctx.drawImage(c,0,0);final.ctx.restore();
    }
  }
  final.ctx.drawImage(c,0,0);return final.c;
}

type Cell={gap:number;f:number;shade:number;ix:number;iy:number;};
function cells(u:number,v:number):Cell{
  const ix=Math.floor(u),iy=Math.floor(v);let f1=Infinity,f2=Infinity,sx=0,sy=0;
  for(let y=iy-1;y<=iy+1;y++)for(let x=ix-1;x<=ix+1;x++){
    const px=x+.18+.64*shapeHash(x,y),py=y+.18+.64*shapeHash(y+72,x+31);
    const d=(px-u)**2+(py-v)**2;
    if(d<f1){f2=f1;f1=d;sx=x;sy=y;}else if(d<f2)f2=d;
  }
  return {gap:Math.sqrt(f2)-Math.sqrt(f1),f:Math.sqrt(f1),shade:shapeHash(sx+9,sy+87),ix:sx,iy:sy};
}
function bottomRoot(a:Uint8ClampedArray,w:number,h:number,guess:number,radius:number):[number,number]|null{
  let bx=-1,by=-1,score=Infinity;
  for(let x=Math.max(1,Math.ceil(guess-radius));x<=Math.min(w-2,Math.floor(guess+radius));x++){
    let y=h-2;while(y>=1&&a[(y*w+x)*4+3]<170)y--;
    if(y<1)continue;
    const d=Math.abs(x-guess)-.08*y;
    if(d<score){score=d;bx=x;by=y;}
  }
  return bx<0?null:[bx,by];
}
function sag(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,s:number){
  ctx.beginPath();ctx.moveTo(x-w,y-h*.11);
  ctx.bezierCurveTo(x-w*.59,y+h*.22,x+s-w*.48,y+h*.39,x+s-w*.36,y+h*.83);
  ctx.bezierCurveTo(x+s-w*.12,y+h*1.13,x+s+w*.56,y+h*1.06,x+s+w*.58,y+h*.73);
  ctx.bezierCurveTo(x+s+w*.70,y+h*.34,x+w*.43,y+h*.16,x+w,y-h*.11);
  ctx.closePath();ctx.fill();
}
/** Rebuild the rock/lava letter shape with different constructions:
 * shattered tiles, a flowing mass, porous foam, strata, molten rivulets, and
 * jagged welded rock. Geometry is independent of the old raster. */
function rockShape(g:GlyphMask,gs:Glyph[],text:string,font:string,size:number,slot:VariantSlot,cfg:FireControls){
  const wind=.25+1.5*cfg.flow,eddy=.25+1.5*cfg.turbulence,rise=.55+.90*cfg.height;
  thickGlyph(g,text,font,size,slot===3?.12:slot===2?.08:slot===5?.03:.045);
  const source=deformMask(g.canvas,(x,py)=>{
    const y=g.baseline+(py-g.baseline)/(.8+.4*cfg.height);
    const u=(x-g.left)/size,v=(y-g.baseline)/size;
    const n=shapeNoise(u*9,v*8),fine=shapeNoise(u*33,v*35)-.5;
    switch(slot){
      case 1:return [x+size*((n-.5)*.076+fine*.027)*eddy,y+size*(shapeNoise(u*12+11,v*13)-.5)*.062];
      case 2:return [x+size*.045*wind*Math.sin(v*8.2+u*3.2),y-size*.072*Math.sin(u*8.8)*smooth((v+1)/1.1)];
      case 3:return [x+size*(n-.5)*.06,y+size*(shapeNoise(u*9,v*8+18)-.5)*.06];
      case 4:return [x+size*.075*wind*Math.sin(u*4+v*12+2*n)+size*.022*fine,y+size*.043*Math.sin(u*7+v*3)];
      case 5:return [x+size*.038*wind*Math.sin(v*4+u*5),y-size*.050*shapeNoise(u*13,v*.95)*smooth((v+.8)/.8)];
      case 6:return [x+size*(.085*(shapeNoise(u*16,v*15)-.5)+.032*fine)*eddy,y+size*(.073*(shapeNoise(v*13,u*15)-.5)+.028*fine)];
    }
  });
  if(slot!==2&&slot!==5)return source;
  const {c,ctx}=canvas(g.width,g.height);ctx.drawImage(source,0,0);ctx.fillStyle="#fff";
  const a=pixelsOf(source);
  for(const letter of gs){
    if(letter.width<size*.10)continue;
    const rng=shapeHash(letter.i+slot,71),other=shapeHash(letter.i+slot,41);
    const num=Math.max(1,(slot===2?1+(letter.width>size*.63?1:0):1+Math.floor(letter.width/(size*.23)))+(cfg.branching>.75?1:cfg.branching<.25?-1:0));
    for(let i=0;i<num;i++){
      const root=bottomRoot(a,g.width,g.height,letter.left+letter.width*(i+.35+.3*rng)/num,letter.width*.24);
      if(!root)continue;
      const j=shapeHash(letter.i*6+i,slot*44);
      sag(ctx,...root,size*(slot===2?.06+.046*j:.016+.017*j),size*(slot===2?.16+.20*other:.16+.32*j)*rise,size*(rng-.5)*.11*wind);
    }
  }
  return c;
}
function renderRock(g:GlyphMask,shape:HTMLCanvasElement,size:number,slot:VariantSlot,id:RockFamily,cfg:FireControls){
  const w=g.width,h=g.height,a=pixelsOf(shape),d=insideDistance(a,w,h);
  const {c,ctx}=canvas(w,h),im=ctx.createImageData(w,h),out=im.data;
  const lava=id==="fireLava",ember=id==="fireEmbers";
  const dark:RGB=ember?[43,17,11]:lava?[54,20,13]:[26,23,23];
  const gray:RGB=ember?[123,61,28]:lava?[127,49,18]:[104,92,84];
  const fire:RGB[]=[[77,7,2],[178,22,2],[249,68,2],[255,147,16],[255,236,106],[255,248,198]];
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=y*w+x,k=i*4,alpha=a[k+3]/255;
    if(alpha<.007)continue;
    const u=(x-g.left)/size,v=(y-g.baseline)/size,depth=d[i]/size,body=smooth(depth/.045);
    const n=shapeNoise(u*9,v*8),grain=(shapeNoise(u*47,v*42)-.5)*(.25+1.5*cfg.turbulence);
    const nx=clamp((d[i-1]-d[i+1])*.5,-1,1),ny=clamp((d[i-w]-d[i+w])*.5,-1,1);
    const light=clamp(.46-nx*.28-ny*.34+n*.23+grain*.17);
    let stone=lerp(dark,gray,light),heat=0,opacity=alpha;
    switch(slot){
      case 1:{
        // Fused fragments: Voronoi crust plates have independently lit faces
        // and narrow glowing faults. A subset has real separations.
        const cell=cells(u*(5+6*cfg.branching)+n*.18,v*(5+6*cfg.branching));
        const ridge=1-smooth(cell.gap/.15);
        const slope=smooth(cell.gap/.22);
        stone=lerp(dark,gray,clamp(.20+.54*cell.shade+.19*light-.12*ridge));
        heat=clamp(ridge*(.78+.20*n)+.10*(1-body));
        if(cell.gap<.026&&cell.shade<.15&&depth>.025)opacity*=smooth(cell.gap/.026);
        stone=lerp(stone,[16,10,8],(1-slope)*.31);
        break;
      }
      case 2:{
        // Rolling viscous magma: smooth lobed glass-like highlights, curved
        // rolling ridges, the outer rim cools into a thin skin.
        const fold=shapeNoise(u*4.8+v*.8,v*3.8),ripple=.5+.5*Math.sin(u*13+v*8+fold*6);
        heat=clamp(.52+.36*ripple+.16*n-.31*(1-body));
        stone=lerp(stone,[34,13,6],.32);
        const spec=Math.pow(ripple,14)*body*(.40+.60*light);
        stone=lerp(stone,[255,206,109],spec*.78);
        break;
      }
      case 3:{
        // Vesicular basalt/ember: bubbles burst and cavities have concave
        // light. Deep pockets are actual alpha holes, unlike an embossed dot.
        const cell=cells(u*(8+12*cfg.branching)+n*.12,v*(7+12*cfg.branching));
        const radius=.20+.13*cell.shade;
        const cavity=1-smooth((cell.f-radius*.75)/(radius*.35));
        const lip=Math.exp(-Math.pow((cell.f-radius)/(radius*.17),2));
        const puncture=smooth((depth-.035)/.015);
        opacity*=1-(cell.shade>.57?.99:0)*cavity*puncture;
        stone=lerp(stone,[12,8,6],cavity*.9);
        heat=clamp(.18+.53*lip+.27*(1-body)-cavity*.3);
        break;
      }
      case 4:{
        // Obsidian and cooled lava strata: successive inclined sheets have
        // actual stepped ridges and bright under-layer seams.
        const wave=v*14+u*3+shapeNoise(u*2.8,v*3.2)*3.7;
        const frac=wave-Math.floor(wave),step=smooth(frac/.35);
        const seam=1-smooth(Math.min(frac,1-frac)/.11);
        stone=lerp(dark,gray,clamp(light*.54+step*.42+grain*.17));
        heat=clamp(seam*(.62+.18*n)*body+.09*(1-body));
        break;
      }
      case 5:{
        // Connected streaming lava routes down the glyph. Inverse sculpted
        // drips continue the longest channels at the bottom.
        const river=shapeNoise(u*(7+10*cfg.branching)+Math.sin(v*6+u*2)*.67*(.25+1.5*cfg.flow),v*2.2);
        const channel=1-smooth(Math.abs(river-.5)/(.089+.062*n));
        heat=clamp(.14+channel*(.78+.17*smooth((v+.65)/.55))+.11*(1-body));
        stone=lerp(stone,[25,11,10],channel*.23);
        break;
      }
      case 6:{
        // Jagged welded clinkers have angular, fractured faces and sharply
        // uneven edges; the luminous fractures remain underneath the rock.
        // Triangular shards, rather than a second Voronoi-cell finish.
        // The sheared lattice is pulled with a multi-scale fault field.
        const f=u*(8+10*cfg.branching)+n*.85;
        const g2=v*(7+10*cfg.branching)+shapeNoise(u*4+9,v*5)*.70;
        const ix=Math.floor(f),iy=Math.floor(g2),fx=f-ix,fy=g2-iy;
        const diag=fx+fy,column=diag<1?0:1;
        const plane=shapeHash(ix*2+column,iy+71);
        const edge=Math.min(fx,1-fx,fy,1-fy,Math.abs(diag-1)*.70);
        const fault=1-smooth(edge/.071);
        stone=lerp(dark,gray,clamp(.13+plane*.56+(column===0?.15:0)+.14*light+grain*.22));
        heat=clamp(fault*(.48+.45*plane)+.22*(1-body));
        if(edge<.038&&shapeHash(ix+column*37,iy)<.20)opacity*=smooth(edge/.038);
        break;
      }
    }
    // Family identity concerns matter state, not just an arbitrary palette.
    // Lava is viscous and largely incandescent, embers are mostly carbon,
    // volcanic rock remains colder with red heat leaking out from the cracks.
    if(lava)heat=clamp(heat*.82+.15+.12*body);
    if(ember)heat=clamp(heat*.88+.035);
    if(!ember&&!lava)heat=clamp(heat*.90);
    heat=clamp(heat+(cfg.heat-.5)*.62);
    const hot=palette(fire,clamp(heat*.91+.07));
    const emit=slot===2?clamp(heat*(lava?1.18:.88)):smooth((heat-(lava?.18:.26))/.59);
    let col=lerp(stone,hot,emit);
    if(slot===2)col=lerp(col,[255,234,168],Math.pow(clamp(heat),8)*light*.26);
    const small=grain*(lava?8:15);
    out[k]=clamp(col[0]+small,0,255);out[k+1]=clamp(col[1]+small,0,255);out[k+2]=clamp(col[2]+small,0,255);out[k+3]=clamp(opacity)*255;
  }
  ctx.putImageData(im,0,0);
  const final=canvas(w,h);
  // Reflected emission is tightly bounded by the actual glyph silhouette.
  if((lava||ember||cfg.glow>.50)&&cfg.glow>0){
    final.ctx.save();final.ctx.globalAlpha=clamp((lava?.27:ember?.17:.12)*cfg.glow*2);final.ctx.filter="blur("+Math.max(1,size*.024)+"px)";
    final.ctx.drawImage(c,0,0);final.ctx.restore();
  }
  final.ctx.drawImage(c,0,0);return final.c;
}

/**
 * Six new constructions for every fire material. Unlike the old variants
 * (which warped the same raster), this starts with the chosen text/font,
 * constructs geometry in alpha space and synthesizes material optics.
 * The original renderer and its six original variants are untouched.
 */
export function renderFireVariant(base:FireRaster,id:string,slot:VariantSlot,size:number,text:string,font:string,options?:GraphyVariantOptions):FireRaster {
  if(id==="fire"&&slot!==2)return renderReferenceFire(base,slot,size,text,font,options);
  const cfg:FireControls={height:graphyParam(options,"height"),flow:graphyParam(options,"flow"),branching:graphyParam(options,"branching"),heat:graphyParam(options,"heat"),glow:graphyParam(options,"glow"),turbulence:graphyParam(options,"turbulence")};
  const isRock=id==="fireEmbers"||id==="fireLava"||id==="volcano";
  const rock=isRock;
  const top=(rock?.40:slot===2?1.52:slot===5?1.37:1.05)*(.72+.56*cfg.height);
  const bottom=(rock?(slot===5?.64:.48):.27)*(.72+.56*cfg.height);
  const g=glyphMask(text,font,size,top,bottom,rock?.35:.48);
  const gs=letters(g,text,font);
  const shape=rock?rockShape(g,gs,text,font,size,slot,cfg):gasShape(g,gs,text,font,size,slot,id as GasFamily,cfg);
  const rendered=rock?renderRock(g,shape,size,slot,id as RockFamily,cfg):renderGas(g,shape,size,slot,id as GasFamily,cfg);
  return {...base,canvas:rendered,baseline:g.baseline,left:g.left,fontAscent:g.fontAscent,fontDescent:g.fontDescent};
}
