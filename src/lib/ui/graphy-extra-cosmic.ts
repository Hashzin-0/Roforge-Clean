import type { FireRaster } from "./graphy-fire-renderer";
import { clamp, deformMask, glyphMask, insideDistance, pixelsOf, shapeHash, shapeNoise } from "./graphy-shape";
import { smooth, type VariantSlot } from "./graphy-variant-kernel";
import { graphyParam, type GraphyVariantOptions } from "./graphy-variant-options";

type RGB=[number,number,number];
type Point=[number,number];
type CosmicId="space"|"spaceTime"|"galaxy";
type CosmicMask=ReturnType<typeof glyphMask>;
type Controls={density:number;flow:number;turbulence:number;relief:number;glow:number;iridescence:number;detail:number;reflection:number;spread:number;saturation:number};
const PI=Math.PI;
const white:RGB=[244,250,255];
const frac=(v:number)=>v-Math.floor(v);
const gauss=(a:number,b:number)=>Math.exp(-((a/b)**2));
const mix=(a:RGB,b:RGB,t:number):RGB=>{const k=clamp(t);return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];};
const mul=(a:RGB,f:number):RGB=>[a[0]*f,a[1]*f,a[2]*f];
const rgba=(c:RGB,a:number)=>`rgba(${Math.round(clamp(c[0],0,255))},${Math.round(clamp(c[1],0,255))},${Math.round(clamp(c[2],0,255))},${clamp(a)})`;
function controls(options?:GraphyVariantOptions):Controls{
  return {density:graphyParam(options,"density"),flow:graphyParam(options,"flow"),turbulence:graphyParam(options,"turbulence"),relief:graphyParam(options,"relief"),glow:graphyParam(options,"glow"),iridescence:graphyParam(options,"iridescence"),detail:graphyParam(options,"detail"),reflection:graphyParam(options,"reflection"),spread:graphyParam(options,"spread"),saturation:graphyParam(options,"saturation")};
}
function fresh(w:number,h:number){
  const c=document.createElement("canvas");c.width=w;c.height=h;
  const ctx=c.getContext("2d",{willReadFrequently:true});if(!ctx)throw new Error("Canvas indisponível.");
  return {c,ctx};
}
function thicker(g:CosmicMask,text:string,font:string,width:number){
  const {c,ctx}=fresh(g.width,g.height);ctx.font=font;ctx.textBaseline="alphabetic";ctx.fillStyle="#fff";ctx.strokeStyle="#fff";ctx.lineJoin="round";
  if(width>0){ctx.lineWidth=width;ctx.strokeText(text,g.left,g.baseline);}ctx.fillText(text,g.left,g.baseline);return c;
}
function noiseField(u:number,v:number,seed:number,detail:number){
  const a=shapeNoise(u*3+seed,v*3.4),b=shapeNoise(u*8+a*2.8,v*8-a*2+seed),c=shapeNoise(u*21+b*1.4,v*22-b*2);
  return a*.52+b*(.37-detail*.11)+c*(.11+detail*.11);
}
/** Jittered points are individually sized, weighted and placed, a procedural
 * star population rather than a repeated sprite. A compact analytic halo
 * makes the brighter points readable at mobile thumbnail sizes. */
function stars(u:number,v:number,seed:number,p:Controls,scale=1){
  const f=(22+p.detail*22)*scale,x=u*f,y=v*f,ix=Math.floor(x),iy=Math.floor(y);
  const r=shapeHash(ix+seed,iy-29);
  if(r<1-(.065+p.density*.23))return 0;
  const dx=frac(x)-(.16+.68*shapeHash(ix+7,iy+seed)),dy=frac(y)-(.16+.68*shapeHash(ix+seed*3,iy+11));
  const radius=.05+.19*r**5,core=Math.exp(-(dx*dx+dy*dy)/(radius*radius));
  const flare=r>.977?gauss(dx,.032)*gauss(dy,.30)+gauss(dy,.032)*gauss(dx,.30):0;
  return clamp((core+flare*.36)*(.55+p.glow*.90));
}
/** Voronoi chunks give space rocks genuine disconnected masks rather than
 * texture dots. The second-nearest distance gives each chunk its fracture. */
function rockCell(u:number,v:number,p:Controls){
  const scale=7+p.detail*8,x=u*scale,y=v*scale,ix=Math.floor(x),iy=Math.floor(y);
  let a=Infinity,b=Infinity,shade=0,cx=0,cy=0;
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
    const gx=ix+i,gy=iy+j,sx=gx+.15+.70*shapeHash(gx+9,gy+13),sy=gy+.15+.70*shapeHash(gx+3,gy+31),dx=x-sx,dy=y-sy,d=dx*dx+dy*dy;
    if(d<a){b=a;a=d;shade=shapeHash(gx+11,gy+42);cx=dx;cy=dy;}
    else if(d<b)b=d;
  }
  return {gap:Math.sqrt(b)-Math.sqrt(a),shade,cx,cy};
}
function grade(c:RGB,u:number,v:number,p:Controls){
  const lum=(c[0]*.2126+c[1]*.7152+c[2]*.0722),sat=.62+p.saturation*.76,glow=.82+p.glow*.36,ir=p.iridescence-.5;
  return c.map((n,k)=>clamp((lum+(n-lum)*sat)*glow+ir*Math.sin(u*7+v*9+k*2.094)*lum*.25,0,255)) as RGB;
}
function lens(u:number,v:number,center:number,strength:number,radius:number){
  const dx=u-center,dy=v+.34,r2=dx*dx+dy*dy;
  // Radial, bounded optical remap: strongest near the chosen singularity,
  // decaying with distance. It mimics lensing visually, not ray traces GR.
  const f=1+strength*Math.exp(-r2/(radius*radius));
  return [dx*f+center,dy*f-.34] as Point;
}
function rawGeometry(g:CosmicMask,id:CosmicId,slot:VariantSlot,size:number,text:string,font:string,p:Controls){
  const large=size*(.035+p.spread*.055),h=g.height,w=g.width,c=(w/2-g.left)/size;
  const rounded=()=>thicker(g,text,font,large);
  let raw=g.canvas;
  if(id==="space"){
    if(slot===1)raw=rounded();
    if(slot===2)raw=thicker(g,text,font,large*2.2);
    if(slot===3)raw=rounded();
    if(slot===4)raw=thicker(g,text,font,large*1.4);
    if(slot===5)raw=thicker(g,text,font,large*1.25);
  }else if(id==="galaxy"){
    if(slot===2||slot===3||slot===4)raw=rounded();
    if(slot===1||slot===5||slot===6)raw=thicker(g,text,font,large*1.55);
  }else if(slot!==3)raw=rounded();
  if((id==="space"&&(slot===1||slot===6))||(id==="galaxy"&&(slot===3||slot===4))||(id==="spaceTime"&&(slot===3||slot===4)))return raw;
  return deformMask(raw,(x,y)=>{
    const u=(x-g.left)/size,v=(y-g.baseline)/size;
    let du=0,dv=0;
    const move=.50+p.flow,rough=.45+p.turbulence*1.1;
    if(id==="space"){
      if(slot===2){du=(shapeNoise(u*6,v*6)-.5)*.16*rough;dv=(shapeNoise(u*5+23,v*4)-.5)*.15*rough;}
      if(slot===3){du=(shapeNoise(u*17,v*18)-.5)*.085*rough;dv=(shapeNoise(u*14,v*17+42)-.5)*.075*rough;}
      if(slot===4){du=Math.sin(v*4+u*1.1)*.032;dv=Math.sin(u*3)*.018;}
      if(slot===5){du=Math.sin(v*7+u*2)*.10*move;dv=Math.sin(u*7+v*3)*.07*move;}
    }else if(id==="galaxy"){
      if(slot===1){du=Math.sin(v*8+u*4)*.085*move;dv=Math.cos(u*5+v*3)*.055*move;}
      if(slot===2){du=Math.sin(v*3)*.036;dv=Math.sin(u*2.7)*.04;}
      if(slot===5){du=(shapeNoise(u*3,v*4)-.5)*.19*move;dv=Math.sin(u*4+v*3)*.07*move;}
      if(slot===6){du=(shapeNoise(u*5+slot,v*6)-.5)*.17*rough;dv=(shapeNoise(u*6,v*5+17)-.5)*.18*rough;}
    }else{
      if(slot===1){const q=lens(u,v,c,.72*move,.77);du=q[0]-u;dv=q[1]-v;}
      if(slot===2){
        const dx=u-c,dy=v+.35,r=Math.hypot(dx,dy),ang=.61*move*Math.exp(-r*r*.7);
        du=dx*Math.cos(ang)-dy*Math.sin(ang)-dx;dv=dx*Math.sin(ang)+dy*Math.cos(ang)-dy;
      }
      if(slot===5){du=Math.sin((v+u*.18)*13)*.055*move;dv=Math.cos((u+v*.24)*7)*.085*move;}
      if(slot===6){const f=(v+.36)*.16*move;du=(u-c)*f;dv=Math.sin(u*3)*.055*move;}
    }
    const nx=clamp(x+du*size,0,w-1),ny=clamp(y+dv*size,0,h-1);
    return [nx,ny];
  });
}
/** Material field and geometry occupancy are computed together in the actual
 * alpha silhouette. Gas, dust, gravitation and rock have different equations. */
function cosmicLayer(g:CosmicMask,raw:HTMLCanvasElement,id:CosmicId,slot:VariantSlot,size:number,p:Controls){
  const {c,ctx}=fresh(g.width,g.height),w=c.width,h=c.height,alpha=pixelsOf(raw),dist=insideDistance(alpha,w,h),im=ctx.createImageData(w,h),out=im.data;
  const center=(w/2-g.left)/size,seed=slot*37+(id==="space"?0:id==="galaxy"?271:613);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=y*w+x,a=alpha[i*4+3];if(!a)continue;
    let u=(x-g.left)/size,v=(y-g.baseline)/size;
    const d=dist[i]/size,edge=1-smooth(d/(.048+.045*p.relief)),dx=u-center,dy=v+.34;
    const nx=clamp((dist[i-1]-dist[i+1])*.5,-1,1)*edge,ny=clamp((dist[i-w]-dist[i+w])*.5,-1,1)*edge;
    const lighting=.67+clamp(.29-nx*.23-ny*.30);
    // Advect the optical/material field coherently (not the UI background).
    // Flow translates the dust/star population; turbulent bending changes
    // clustered density without flickering individual points independently.
    const fu=u+(p.flow-.5)*.47+Math.sin(v*6+u*2)*(p.turbulence-.5)*.21;
    const fv=v+Math.sin(u*4+v*2)*(p.flow-.5)*.20+(shapeNoise(u*4,v*4+seed)-.5)*(p.turbulence-.5)*.36;
    const n=noiseField(fu,fv,seed,p.detail),small=shapeNoise(fu*16+seed,fv*17),light=stars(fu,fv,seed,p);
    let col:RGB=[15,19,45],opacity=1,glint=0;
    if(id==="space"){
      switch(slot){
        case 1:
          col=mix([5,10,29],[63,113,207],clamp(n*.43+edge*.10));glint=light;break;
        case 2:{
          const cloud=smooth((n-.20+p.density*.10)/.65),filament=gauss(n-.59,.10);
          col=mix([19,13,55],mix([69,126,237],[251,76,193],small),cloud);
          opacity=(.28+.72*cloud)*smooth((d+.009)/.045);glint=light*.62+filament*.20;break;
        }
        case 3:{
          const rock=rockCell(u,v,p),pit=shapeNoise(u*30,v*30);
          const cut=.045+p.spread*.055;opacity=smooth((rock.gap-cut)/.035);
          const relief=clamp(.40+rock.shade*.28-rock.cx*.19-rock.cy*.26);
          col=mul(mix([57,55,73],[192,179,153],relief),.68+.32*small);
          col=mix(col,[27,25,39],gauss(pit-.23,.07)*(.28+p.relief*.27));
          glint=gauss(rock.gap-cut-.03,.04)*.18+light*.06;break;
        }
        case 4:{
          const lat=Math.sin(v*12+Math.sin(u*2)*3+small*.3);
          col=mix([36,31,63],[133,175,204],clamp(.35+lat*.21+n*.34));
          col=mix(col,[223,156,93],gauss(lat-.3,.27)*.44);
          glint=gauss(ny+nx*.62+.22,.16)*(.20+.25*p.reflection);break;
        }
        case 5:{
          const curtains=Math.sin(u*17+v*6+n*8*p.turbulence),sheet=smooth((curtains+.34)/1.24);
          const folds=gauss(curtains-.86,.21);
          col=mix([12,30,63],mix([36,232,167],[125,111,245],small),.25+.75*sheet);
          opacity=.17+.83*smooth((sheet+n*.3-.22)/.81);
          glint=folds*(.18+p.glow*.27)+light*.23;break;
        }
        default:opacity=.10+.23*n;col=mix([10,16,35],[44,104,172],n);glint=light*.25;
      }
    }else if(id==="galaxy"){
      const r=Math.hypot(dx*.72,dy),theta=Math.atan2(dy,dx*.72);
      switch(slot){
        case 1:{
          const arm=.5+.5*Math.cos(theta*2.1+r*11+p.flow*3+n*.52);
          const nucleus=gauss(r,.42),gas=clamp(.15+arm*.62+n*.24+nucleus*.31);
          col=mix([9,10,34],mix([77,137,245],[235,113,179],small),gas);
          opacity=.24+.76*smooth((gas-.18)/.68);glint=light+gauss(arm-.78,.15)*.16;break;
        }
        case 2:{
          const bar=gauss(dy+Math.sin(u*2.3)*.039,.10+p.spread*.055);
          const arm=.5+.5*Math.cos(theta*2+r*13+n*2);
          const core=clamp(bar*.78+n*.38);
          col=mix([12,14,42],mix([115,158,255],[246,203,146],core),clamp(core+arm*.18));
          opacity=.32+.68*clamp(bar+n*.56+arm*.2);glint=light+bar*.12;break;
        }
        case 3:{
          const core=smooth(d/(.045+.08*p.spread));
          col=mix([90,46,23],[235,208,144],clamp(.31+core*.49+n*.21));
          opacity=.78+.22*core;glint=stars(u,v,seed,p,1.35)*.88+core*.13;break;
        }
        case 4:{
          const ring=gauss(d-(.021+.025*p.spread),.017+p.density*.012);
          const halo=gauss(d-(.054+.026*p.spread),.020)*small;
          opacity=.070+.89*ring*(.52+.48*n)+halo*.16;
          col=mix([27,21,63],mix([105,164,255],[246,167,206],small*.65),ring);
          glint=stars(fu,fv,seed,p,1.1)*ring+ring*.19*n;break;
        }
        case 5:{
          const l=gauss(dy-.08*Math.sin(u*3.4),.11),r2=gauss(dy+.14+.10*Math.sin(u*4.1),.08);
          col=mix([13,11,44],mix([225,93,152],[77,184,253],r2/(l+r2+.01)),clamp(.22+.53*(l+r2)+n*.21));
          opacity=.3+.7*clamp(l+r2+n*.44);glint=light+gauss(l-r2,.20)*.12;break;
        }
        default:{
          const knot=smooth((n+.17*small-.34)/(.49-.17*p.density));
          const dust=gauss(small-.26,.07);
          col=mix([12,13,45],mix([79,159,238],[196,77,216],small),clamp(knot*.87));
          opacity=clamp(.16+knot*.82-dust*.14);glint=light*.85+knot*.10;
        }
      }
    }else{
      switch(slot){
        case 1:{
          const rad=Math.hypot(dx*.83,dy);
          const l=lens(u,v,center,.65*p.flow,.68);u=l[0];v=l[1];
          const horizon=gauss(rad-(.22+.14*p.spread+(n-.5)*(p.turbulence+.15)*.035),.045),disk=gauss(dy-Math.sin(dx*5)*.07+(small-.5)*.025*(.2+p.turbulence),.058);
          // A dark inner shadow with photon-ring-like bright arcs, and
          // compressed stellar positions from a single coherent remap.
          const shadow=1-smooth((rad-.12)/.13);
          col=mix([15+22*n,24+35*n,52+60*n],[239,150,83],clamp(horizon*.86+disk*.39));
          col=mix(col,[3,4,13],shadow*.82);opacity=.78+.22*edge;
          glint=stars(u+(p.turbulence-.5)*Math.sin(v*10)*.09,v,seed,p)+horizon*(.19+p.glow*.35);break;
        }
        case 2:{
          const rad=Math.hypot(dx*.9,dy),theta=Math.atan2(dy,dx*.9);
          const spiral=.5+.5*Math.sin(rad*21-theta*2+p.flow*5+n*1.4),rim=gauss(spiral-.85,.19);
          col=mix([13,17,53],[111,171,252],clamp(spiral*.62+n*.32));
          opacity=.27+.73*spiral;glint=rim*.34+light*.43;break;
        }
        case 3:{
          // Curved ruled surface: the projected grid lines and true alpha
          // gaps make letterforms an open spacetime mesh, not a flat fill.
          const gx=u*10+Math.sin(v*4+dx*1.8)*.65*p.flow,gy=v*10+Math.exp(-dx*dx)*.9*p.relief;
          const line=Math.max(gauss(Math.min(frac(gx),1-frac(gx)),.10),gauss(Math.min(frac(gy),1-frac(gy)),.10));
          col=mix([13,45,80],[82,212,248],line);opacity=.07+.93*line;glint=line*.25;break;
        }
        case 4:{
          const pulse=gauss(Math.sin(u*9+v*5)-.75,.32);
          col=mix([38,34,91],[136,205,252],clamp(.48+pulse*.36+edge*.15));
          glint=pulse*.22+light*.24;break;
        }
        case 5:{
          const wave=frac(Math.hypot(dx*.84,dy-.1)*(8+p.detail*9)+Math.sin(dx*3)*.12);
          const front=gauss(wave-.20,.14);
          col=mix([27,61,106],[105,224,255],front);opacity=.30+.70*front;
          glint=front*.35;break;
        }
        default:{
          const f=Math.abs(dx)*.14+Math.abs(dy);
          const a=gauss(frac((u+v*1.65)*7)-.4,.11),b=gauss(frac((u-v*1.65)*7)-.6,.13);
          const ray=Math.max(a,b),cross=gauss(f-.39,.05);
          col=mix([12,13,46],mix([60,195,255],[221,100,252],smooth(dy+.6)),clamp(ray+cross*.55));
          opacity=.09+.91*clamp(ray+cross*.75);glint=ray*.19+cross*.35;
        }
      }
    }
    if(id!=="spaceTime"||slot===4)col=mul(col,lighting);
    const spec=gauss(nx*.52+ny+.24,.15)*(.06+.15*p.reflection)*p.relief;
    col=grade(mix(col,white,clamp(glint+spec)),u,v,p);
    const k=i*4;out[k]=col[0];out[k+1]=col[1];out[k+2]=col[2];out[k+3]=a*clamp(opacity);
  }
  ctx.putImageData(im,0,0);return c;
}

/** Planetary front/back ring occlusion wraps around the text volume. */
function orbit(g:CosmicMask,layer:HTMLCanvasElement,size:number,p:Controls){
  const {c,ctx}=fresh(g.width,g.height),cx=g.width*.5,cy=g.baseline-g.ascent*.48,rx=Math.max(size*.45,(g.width-g.left*1.3)*.51),ry=size*(.23+p.spread*.09),tilt=-.13;
  const ring=(start:number,end:number,tone:RGB,width:number)=>{
    ctx.save();ctx.strokeStyle=rgba(tone,.70);ctx.lineWidth=width;ctx.shadowColor=rgba(tone,.85);ctx.shadowBlur=size*(.018+.035*p.glow);
    ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,tilt,start,end);ctx.stroke();ctx.restore();
  };
  ring(PI,PI*2,[139,165,226],size*.032);ring(PI,PI*2,[235,188,120],size*.014);
  ctx.drawImage(layer,0,0);
  ring(0,PI,[127,174,231],size*.05);ring(0,PI,[235,215,157],size*.014);
  return c;
}
/** An actual connected star graph is sampled from the glyph with randomized
 * positions and radii; lines may only connect through occupied glyph pixels. */
function constellation(g:CosmicMask,raw:HTMLCanvasElement,layer:HTMLCanvasElement,size:number,p:Controls){
  const {c,ctx}=fresh(g.width,g.height),a=pixelsOf(raw),w=g.width,h=g.height,step=size*(.10-.035*p.detail),points:Point[]=[];
  const inside=(x:number,y:number)=>x>=1&&x<w-1&&y>=1&&y<h-1&&a[(Math.floor(y)*w+Math.floor(x))*4+3]>130;
  ctx.drawImage(layer,0,0);
  for(let y=step*.5,j=0;y<h;y+=step,j++)for(let x=step*.5,i=0;x<w;x+=step,i++){
    const px=x+(shapeHash(i+23,j)-.5)*step*.75,py=y+(shapeHash(i,j+19)-.5)*step*.75;
    if(inside(px,py)&&shapeHash(i+51,j+33)<.40+p.density*.48)points.push([px,py]);
  }
  ctx.strokeStyle=rgba([111,159,240],.40+p.glow*.24);ctx.lineWidth=Math.max(.7,size*.009);ctx.beginPath();
  for(let i=0;i<points.length;i++){
    const [x,y]=points[i];let nearest=-1,distance=step*2.35;
    for(let j=i+1;j<points.length;j++){
      const [xx,yy]=points[j],d=Math.hypot(xx-x,yy-y);
      if(d<distance&&inside(x+(xx-x)*.33,y+(yy-y)*.33)&&inside(x+(xx-x)*.66,y+(yy-y)*.66)){nearest=j;distance=d;}
    }
    if(nearest>=0){ctx.moveTo(x,y);ctx.lineTo(...points[nearest]);}
  }
  ctx.stroke();
  for(let i=0;i<points.length;i++){
    const [x,y]=points[i],r=size*(.006+.021*shapeHash(i+81,31)**4);
    ctx.fillStyle="#eaf6ff";ctx.shadowColor="#83b7ff";ctx.shadowBlur=size*(.012+.035*p.glow);
    ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fill();
  }
  ctx.shadowBlur=0;return c;
}

/** Temporal trails are real staggered translucent silhouettes with directional
 * stretching and color shift. The original sharp glyph stays visible. */
function temporal(g:CosmicMask,layer:HTMLCanvasElement,size:number,p:Controls){
  const {c,ctx}=fresh(g.width,g.height);
  for(let i=5;i>=1;i--){
    const {c:t,ctx:q}=fresh(g.width,g.height);q.drawImage(layer,0,0);q.globalCompositeOperation="source-in";
    q.fillStyle=i%2?"#7265dc":"#4dbbd5";q.fillRect(0,0,t.width,t.height);
    ctx.save();ctx.globalAlpha=(.09+.06*p.glow)*(6-i);ctx.translate(-i*size*(.036+.016*p.flow),i*size*.019);ctx.scale(1+i*.009,1);ctx.drawImage(t,0,0);ctx.restore();
  }
  ctx.drawImage(layer,0,0);return c;
}
function tidal(g:CosmicMask,layer:HTMLCanvasElement,size:number,p:Controls){
  const {c,ctx}=fresh(g.width,g.height);
  const curl=deformMask(layer,(x,y)=>[x+Math.sin(y/size*7+x/size)*size*.11*p.flow,y+Math.sin(x/size*4)*size*.055]);
  const q=curl.getContext("2d");if(q){q.globalCompositeOperation="source-in";q.fillStyle="#cd6da5";q.fillRect(0,0,c.width,c.height);}
  ctx.globalAlpha=.34+p.density*.19;ctx.drawImage(curl,-size*.071,size*.052);ctx.globalAlpha=1;ctx.drawImage(layer,0,0);return c;
}

/** The existing galaxy material is left alone by the dispatcher when it has
 * no variant. These are independent procedural visual grammars for opt-in
 * slots; space/time use the same typed entry. No scene background is painted. */
export function renderCosmicVariant(base:FireRaster,id:string,slot:VariantSlot,size:number,text:string,font:string,options?:GraphyVariantOptions):FireRaster{
  if(id!=="space"&&id!=="spaceTime"&&id!=="galaxy")return base;
  const g=glyphMask(text,font,size,.56,.52,.48),p=controls(options);
  const raw=rawGeometry(g,id,slot,size,text,font,p),layer=cosmicLayer(g,raw,id,slot,size,p);
  let canvas=layer;
  if(id==="space"&&slot===4)canvas=orbit(g,layer,size,p);
  if(id==="space"&&slot===6)canvas=constellation(g,raw,layer,size,p);
  if(id==="spaceTime"&&slot===4)canvas=temporal(g,layer,size,p);
  if(id==="galaxy"&&slot===5)canvas=tidal(g,layer,size,p);
  const ctx=canvas.getContext("2d");if(ctx){ctx.clearRect(0,0,canvas.width,1);ctx.clearRect(0,canvas.height-1,canvas.width,1);ctx.clearRect(0,0,1,canvas.height);ctx.clearRect(canvas.width-1,0,1,canvas.height);}
  return {canvas,left:g.left,baseline:g.baseline,fontAscent:g.fontAscent,fontDescent:g.fontDescent};
}
