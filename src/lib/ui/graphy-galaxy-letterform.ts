import type { FireRaster } from "./graphy-fire-renderer";
import { clamp, deformMask, glyphMask, insideDistance, pixelsOf, shapeHash, shapeNoise } from "./graphy-shape";
import { smooth, type VariantSlot } from "./graphy-variant-kernel";
import { graphyParam, type GraphyVariantOptions } from "./graphy-variant-options";

type Morphology=0|VariantSlot;
type RGB=[number,number,number];
type Mask=ReturnType<typeof glyphMask>;
type Letter={left:number;right:number;cx:number;cy:number;rx:number;ry:number;nx:number;ny:number;ax:number;ay:number;bx:number;by:number;seed:number;phase:number};
type Parameters=ReturnType<typeof parameters>;
type Flux={warm:number;blue:number;ion:number;dust:number;density:number};
const g=(x:number,w:number)=>Math.exp(-((x/Math.max(.001,w))**2));
function parameters(options?:GraphyVariantOptions){
  return {density:graphyParam(options,"density"),flow:graphyParam(options,"flow"),
    turbulence:graphyParam(options,"turbulence"),relief:graphyParam(options,"relief"),
    glow:graphyParam(options,"glow"),iridescence:graphyParam(options,"iridescence"),
    detail:graphyParam(options,"detail"),spread:graphyParam(options,"spread"),saturation:graphyParam(options,"saturation")};
}
function surface(w:number,h:number){
  const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});if(!ctx)throw Error("Canvas indisponível.");
  return {canvas,ctx};
}
function grain(x:number,y:number,s:number,p:Parameters){
  const a=shapeNoise(x*3.3+s,y*3.6),b=shapeNoise(x*9.5+a*2.45,y*9.1-a*2.2+s),
    c=shapeNoise(x*27.5+b*1.9,y*25.5+b*2.6+s*2);
  return a*.42+b*(.43-p.detail*.09)+c*(.15+p.detail*.09);
}
function graphemes(text:string){
  return typeof Intl.Segmenter==="function"?Array.from(new Intl.Segmenter(undefined,{granularity:"grapheme"}).segment(text),s=>s.segment):Array.from(text);
}
/** The original text is shaped as a whole string by Canvas. These local
 * addresses merely guide gravity and light; glyphs are never individually
 * drawn, so kerning, joining scripts and grapheme clusters keep their
 * native positions. Nuclei are anchored to actual occupied strokes,
 * not the transparent counters of A, O, B, etc. */
function letters(mask:Mask,text:string,font:string,size:number):Letter[]{
  const {canvas,width:w,height:h}=mask,ctx=canvas.getContext("2d")!;ctx.font=font;
  const rgba=pixelsOf(canvas),dist=insideDistance(rgba,w,h),tokens=graphemes(text||"Texto");
  const rtl=/^[\s\p{P}]*[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(text);
  const total=ctx.measureText(text||"Texto").width;
  let prefix="";const result:Letter[]=[];
  tokens.forEach((glyph,seed)=>{
    const start=ctx.measureText(prefix).width;prefix+=glyph;
    const end=ctx.measureText(prefix).width;
    if(/^\s+$/u.test(glyph)||end-start<.25)return;
    const a=mask.left+(rtl?total-end:start),b=mask.left+(rtl?total-start:end);
    let l=Math.max(1,Math.floor(a)),r=Math.min(w-2,Math.ceil(b)),top=h,bottom=0,inkL=w,inkR=0;
    if(r<l)return;
    for(let y=1;y<h-1;y++)for(let x=l;x<=r;x++)if(rgba[(y*w+x)*4+3]>127){
      top=Math.min(y,top);bottom=Math.max(y,bottom);inkL=Math.min(inkL,x);inkR=Math.max(inkR,x);
    }
    if(bottom<=top)return;
    // The centroid references the core body, not a separate accent above.
    const cx=(inkL+inkR)/2,cy=(top+bottom)/2;
    const rx=Math.max(size*.12,(inkR-inkL)*.55),ry=Math.max(size*.15,(bottom-top)*.56);
    let nx=cx,ny=cy,ax=cx,ay=cy,bx=cx,by=cy,best=-Infinity,scoreA=-Infinity,scoreB=-Infinity;
    for(let y=top;y<=bottom;y++)for(let x=l;x<=r;x++){
      const d=dist[y*w+x];if(d<=0)continue;
      const value=d-Math.hypot((x-cx)*.33,(y-cy)*.24);
      if(value>best){best=value;nx=x;ny=y;}
      const va=d*.62-Math.hypot((x-(cx-rx*.43))*.62,(y-(cy-ry*.43))*.60),
        vb=d*.62-Math.hypot((x-(cx+rx*.43))*.62,(y-(cy+ry*.43))*.60);
      if(va>scoreA){scoreA=va;ax=x;ay=y;}
      if(vb>scoreB){scoreB=vb;bx=x;by=y;}
    }
    // Do not consume ink from a neighboring letter; each grain population
    // and deformation is coherent with its own glyph.
    l=Math.max(1,Math.floor(a-size*.085));r=Math.min(w-2,Math.ceil(b+size*.085));
    result.push({left:l,right:r,cx,cy,rx,ry,nx,ny,ax,ay,bx,by,seed:seed+71,phase:(shapeHash(seed,19)-.5)*.43});
  });
  return result.sort((a,b)=>a.cx-b.cx);
}
function address(gs:Letter[],w:number){
  const map:(Letter|undefined)[]=Array(w);let i=0;
  for(let x=0;x<w;x++){
    while(i<gs.length-1&&x>(gs[i].cx+gs[i+1].cx)*.5)i++;
    const q=gs[i];if(q&&x>=q.left&&x<=q.right)map[x]=q;
  }
  return map;
}
function warp(q:Letter,x:number,y:number,slot:Morphology,size:number,p:Parameters):[number,number]{
  const u=(x-q.cx)/q.rx,v=(y-q.cy)/q.ry,r=Math.hypot(u,v),a=Math.atan2(v,u),
    move=.58+.68*p.flow,rough=.50+1.05*p.turbulence;
  if(r>2.5)return [x,y];
  const n=grain(u,v,q.seed,p)-.5,j=shapeNoise(u*6.1+q.seed,v*6.8)-.5;
  let xx=u,yy=v;
  if(slot===0||slot===1){
    // Differential rotation of the actual lettering mass. Outer stellar
    // filaments turn more slowly than the inner track; the font itself
    // bends into the arm, without a second disk painted behind it.
    const turn=move*(slot===1?.52:.28)*Math.exp(-r*r*.48)+q.phase*.22;
    const arm=spiral(u,v,n+.5,p,slot,q.phase+.55).ridge;
    const swell=1+(.082+.10*p.relief)*Math.sin(a*(slot===0?3:2)+r*3.8+q.phase)*Math.exp(-r*.40)
      +(.16+.08*p.relief)*(arm-.4);
    xx=(Math.cos(a+turn)*r)/swell;yy=(Math.sin(a+turn)*r)/swell;
    xx+=.055*n*rough;yy+=.09*j*rough;
  }else if(slot===2){
    // A stellar bar straightens the central mass; the outer strokes
    // shear away from the bar ends in different directions.
    const central=g(v,.25+.10*p.relief);
    xx=u/(1+.28*central)+.23*v*(1-central)*move;
    yy=v+.23*Math.sin(u*2.08+q.phase)*Math.abs(v)*move+.07*j*rough;
  }else if(slot===3){
    // The projected ellipsoidal galaxy is smooth and spheroidal; it has
    // no organized arms. Rounded radial mass varies at the stroke caps.
    const oval=1+.11*p.relief*g(r-.8,.50),tilt=(p.flow-.5)*.14;
    xx=(u*Math.cos(tilt)-v*Math.sin(tilt))/oval+.041*n;
    yy=(u*Math.sin(tilt)+v*Math.cos(tilt))/oval+.035*j;
  }else if(slot===4){
    // Expanding ring wave: the glyph's own cross section is puffed and
    // retracted, with curved annular sections rather than a separate ring.
    const pulse=1+.14*move*Math.sin(2*a+q.phase)+.10*p.relief*g(r-.85,.35);
    xx=u/pulse+.07*n*rough;yy=v/pulse+.09*j*rough;
  }else if(slot===5){
    // Two local gravitational centers stretch the same existing strokes
    // in opposite directions, creating a tidal deformation in each glyph.
    const shear=.27*move*Math.tanh(v*2.55),stretch=1+.19*move*g(u-.17,.56);
    xx=(u+shear)/stretch+.09*n*rough;
    yy=v+.17*move*Math.sin((u+.2)*3.6)+.10*j*rough;
  }else{
    // Irregular clouds have no global symmetry; asymmetric coherent
    // density structures tear, pinch and rejoin the actual glyph body.
    xx=u+(.23+.19*p.relief)*n*rough+.10*j*move;
    yy=v+(.25+.14*p.relief)*(shapeNoise(u*3.7,v*3.1+q.seed)-.5)*rough+.06*move*Math.sin(u*4.7);
  }
  const px=q.cx+xx*q.rx,py=q.cy+yy*q.ry;
  return [clamp(px,q.left,q.right),py];
}
function spiral(u:number,v:number,n:number,p:Parameters,mode:0|1|2,phase:number){
  const r=Math.hypot(u,v),theta=Math.atan2(v,u),pitch=.35+.14*p.flow,
    bar=.39+.08*p.spread,rr=Math.max(mode===2?bar:.08,r);
  // A logarithmic density ridge r=r0 exp(theta*tan(pitch)), warped by
  // dust turbulence. This is a stellar density pattern along the glyph's
  // own bent strokes: no image or field outside the stellar letter.
  const arms=mode===0?3:2;
  const phaseAngle=arms*(theta-(1/Math.tan(pitch))*Math.log(rr/(mode===2?bar:.28))+phase)
    +(n-.5)*(.40+1.05*p.turbulence);
  const distance=Math.atan2(Math.sin(phaseAngle),Math.cos(phaseAngle))/arms*Math.max(.14,r)*Math.sin(pitch);
  const width=(mode===0?.22:mode===1?.14:.18)+.095*p.relief;
  const widthAtRadius=width*(.72+.24*r);
  const ridge=(.76*g(distance,widthAtRadius)+.24*g(distance,widthAtRadius*1.9))*(mode===2?smooth((r-bar*.72)/.25):1);
  const dust=g(distance+widthAtRadius*.77,widthAtRadius*.42)*ridge**.42;
  const stellarBar=mode===2?Math.exp(-((u/(bar*1.5))**4)-(v/(.17+.09*p.relief))**2):0;
  return {ridge,dust,stellarBar};
}
function flux(q:Letter,x:number,y:number,d:number,size:number,slot:Morphology,p:Parameters,n:number,f:number):Flux{
  const u=(x-q.cx)/q.rx,v=(y-q.cy)/q.ry,r=Math.hypot(u,v),theta=Math.atan2(v,u);
  const k=Math.hypot((x-q.nx)/Math.max(size*.10,q.rx*.42),(y-q.ny)/Math.max(size*.09,q.ry*.34));
  const bulge=Math.exp(-2.35*k**.82),fragment=smooth((n-.20)/.70),clump=.31+1.03*f*f+.25*n;
  if(slot===0||slot===1||slot===2){
    const s=spiral(u,v,n,p,slot,slot===2?0:q.phase+.55+(slot===1?.33:0));
    const arm=s.ridge*(.62+.56*fragment);
    const disk=(.27+.19*n)*Math.exp(-r*.48);
    return {warm:disk+bulge*(1.20+.50*p.glow)+s.stellarBar*1.03,
      blue:arm*(.63+clump*.67)*(slot===1?1.48:1.25)+(slot===0?.34:.19)*fragment,
      ion:Math.pow(f,2.8)*arm*(.93+.83*p.iridescence),
      dust:s.dust*(.43+.62*n),density:(slot===0?.17:.115)+arm*1.06+bulge*.51+s.stellarBar*.63};
  }
  if(slot===3){
    const tilt=(p.flow-.5)*.31,c=Math.cos(tilt),s=Math.sin(tilt);
    const rr=Math.hypot(c*u-s*v,(s*u+c*v)*(.77+.35*p.relief));
    // Sersic-like older stellar spheroids are diffuse and warm. Every
    // character carries its own concentration of these old stars.
    const spheroid=.62*Math.exp(-1.14*rr**.65);
    return {warm:spheroid*(.57+.48*n)+bulge*1.14+.29*f,
      blue:.039+.11*fragment,ion:0,dust:.04*(1-n),density:.39+spheroid*.68+bulge*.34};
  }
  if(slot===4){
    // Star formation travels along a compressed annular wave projected
    // onto the real stroke surface. The inner part of a broad stroke has
    // fewer stars, giving the letters genuine translucent annuli.
    const rim=size*(.021+.023*p.relief)*(1+.30*Math.sin(theta*3+q.phase)+.18*(n-.5)),annular=g(d-rim,rim*.85);
    const waveRadius=.67+.15*p.spread+.11*Math.sin(theta*2+q.phase+p.flow*2)+(n-.5)*.15*p.turbulence;
    const wave=g(r-waveRadius,.18+.10*p.relief),ridge=(annular*.56+wave*.44)*(.65+.58*fragment);
    return {warm:.095+bulge*.51+wave*.15,blue:ridge*clump*1.58,
      ion:ridge*Math.pow(f,3.3)*1.13,dust:g(d-rim*2.2,rim*.45)*(.32+.4*n),
      density:.17+ridge*.92+bulge*.17};
  }
  if(slot===5){
    const ax=(x-q.ax)/q.rx*1.31,ay=(y-q.ay)/q.ry*1.18,bx=(x-q.bx)/q.rx*1.40,by=(y-q.by)/q.ry*1.21;
    const da=Math.hypot(ax,ay),db=Math.hypot(bx,by);
    const aa=spiral(ax,ay,n,p,1,q.phase+.35),bb=spiral(bx,by,n,p,1,-q.phase-.38);
    const a=g(da,.34),b=g(db,.31);
    const bridge=g(v+.33*Math.sin(u*2.2),.19+.09*p.relief)*g(u,.8);
    const stream=(aa.ridge*g(da,1.12)+bb.ridge*g(db,1.08))*.85+bridge*.73;
    return {warm:.15+bulge*.19+a*1.05+b*.85,blue:stream*(.74+.63*clump),
      ion:stream*Math.pow(f,3.2)*.94,dust:Math.max(aa.dust*g(da,1.05),bb.dust*g(db,1))*n*.62,
      density:.14+stream*.91+(a+b)*.52};
  }
  const c1=g(Math.hypot((u+.39)*1.2,(v-.04)*.82),.62+.16*p.relief),
    c2=g(Math.hypot((u-.22)*.86,(v+.41)*1.4),.48+.16*p.relief),
    c3=g(Math.hypot((u-.52)*1.4,(v-.48)*.82),.40+.12*p.relief);
  const clouds=(c1*.78+c2+c3*.88)*(.34+.94*fragment),
    filament=g(n-.51,.13)*clouds;
  return {warm:.11+bulge*.36+c1*.21+c2*.18,blue:clouds*clump*.88,
    ion:clouds*Math.pow(f,3.1)*1.20,dust:g(f-.23,.12)*clouds*.58,
    density:.23+clouds*.78+filament*.25};
}
/** Deterministic sparse stellar knots at two scales. Jittered locations,
 * different temperatures and radii: not a repeated star or galaxy bitmap. */
function starField(x:number,y:number,q:Letter,p:Parameters,density:number,size:number){
  const at=(cell:number,seed:number)=>{
    const xx=x/cell,yy=y/cell,ix=Math.floor(xx),iy=Math.floor(yy),
      h=shapeHash(ix+q.seed+seed,iy+seed*3);
    if(h<1-(.07+.26*density)*(.70+.62*p.density))return 0;
    const dx=xx-ix-(.13+.74*shapeHash(ix+seed,iy+q.seed+17)),
      dy=yy-iy-(.13+.74*shapeHash(ix+q.seed+31,iy-seed));
    const rr=.060+.20*Math.pow(h,5),d=Math.hypot(dx,dy);
    return (g(d,rr)+.10*g(d,rr*2.0))*(.44+.56*h);
  };
  return clamp(at(Math.max(2,size*(.031+.008*(1-p.detail))),7)*.81+
    at(Math.max(4,size*(.070-.011*p.detail)),71)*.73);
}

/**
 * Galaxy letterforms. Astronomical inspiration: ESA/Hubble's spiral arms,
 * starforming regions, dust lanes and barred nuclei
 * https://esahubble.org/news/heic0706/; NASA/Hubble old stellar spheroids,
 * ring galaxies and interacting systems
 * https://science.nasa.gov/mission/hubble/science/universe-uncovered/hubble-galaxies/.
 *
 * Galaxy material is synthesized WITHIN a deformed glyph's density
 * support, not composited on top of typography or a large galactic disk.
 * Each occupied pixel is a stellar population. No backdrop, no word-wide
 * spiral, ring, halo, duplicate font image or externally fetched asset.
 * Transparent counters and inter-letter spaces stay transparent.
 */
export function renderGalaxyLetterform(text:string,font:string,size:number,slot?:VariantSlot,options?:GraphyVariantOptions):FireRaster {
  const mode:Morphology=slot??0,p=parameters(options),value=text||"Texto";
  const mask=glyphMask(value,font,size,.44,.42,.42),{width:w,height:h}=mask;
  const baseCtx=mask.canvas.getContext("2d")!;
  // Build a locally thickened, deformable distribution of stellar matter.
  // This never draws a colored font. Only the eventual occupancy and
  // local stellar radiance become visible in the output.
  baseCtx.font=font;baseCtx.textBaseline="alphabetic";
  baseCtx.strokeStyle="#fff";baseCtx.lineJoin="round";
  baseCtx.lineWidth=size*(mode===3?.055:mode===4?.046:mode===0?.043:.031)*(.75+.5*p.relief);
  baseCtx.strokeText(value,mask.left,mask.baseline);
  const gs=letters(mask,value,font,size),lookup=address(gs,w);
  const warped=deformMask(mask.canvas,(x,y)=>{
    const q=lookup[x];
    return q?warp(q,x,y,mode,size,p):[x,y];
  });
  const alpha=pixelsOf(warped),dist=insideDistance(alpha,w,h);
  const {canvas,ctx}=surface(w,h),image=ctx.createImageData(w,h),out=image.data;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=y*w+x,a=alpha[i*4+3]/255;
    // Strictly no light outside the actually deformed letter geometry.
    // Even star knots are clipped by this occupancy.
    if(a<=.003)continue;
    const q=lookup[x];if(!q)continue;
    const u=(x-q.cx)/q.rx,v=(y-q.cy)/q.ry,d=dist[i];
    const n=grain(u,v,q.seed,p),f=shapeNoise(u*(15+p.detail*13)+q.seed*3,v*26+n*2.8);
    const phot=flux(q,x,y,d,size,mode,p,n,f);
    const edgeSoft=Math.max(1,size*(.013+.023*p.turbulence)),
      boundary=smooth((d+a*.78)/edgeSoft),cloud=smooth((n-.15)/.71);
    const star=starField(x,y,q,p,clamp(phot.density),size)*.76;
    // Dust obscures emission. A turbulent edge erodes into stellar grains;
    // a real transparent density falloff replaces any font-shaped solid fill.
    const extinction=Math.exp(-phot.dust*(1.41+1.28*p.turbulence));
    const coreNoise=.62+.56*cloud+.16*f;
    let density=phot.density*coreNoise*(.71+.53*p.density)*extinction;
    if(mode===6)density*=smooth((n+.23*f-.25)/(.66-.12*p.turbulence));
    if(mode===4)density*=.70+.30*cloud;
    // In a spiral/bar/tidal system the inter-arm medium is largely
    // transparent. Concentrated arms and compact nuclei determine the
    // actual alpha topology, while isolated stars survive in their gaps.
    const structural=mode===0||mode===1||mode===2||mode===5?smooth((density-.07)/.84):clamp(density*1.07);
    const opacity=a*clamp((.025+structural)*(.20+.80*boundary)+star*.88*(.50+.50*boundary),0,1);
    if(opacity<.008)continue;
    // Visible light from old (warm) and young (blue) stellar populations;
    // local HII knots, dust lanes, white stellar nuclei. No flat purple fill.
    const warm:RGB=mode===3?[1,.59+.12*p.iridescence,.22+.12*p.iridescence]:[1,.72,.44],
      blue:RGB=[.15,.45,1],pink:RGB=[1,.16,.42],white:RGB=[1,.98,.93];
    const exposure=(1.05+1.03*p.glow),spectral=.70+.62*p.iridescence;
    const emissiveWarm=phot.warm*extinction*(.71+.39*cloud),
      emissiveBlue=phot.blue*extinction*(.64+.50*cloud),
      emissiveIon=phot.ion*spectral;
    const rgb:RGB=[0,0,0];
    for(let k=0;k<3;k++){
      const E=warm[k]*emissiveWarm+blue[k]*emissiveBlue+pink[k]*emissiveIon+
        white[k]*(star*1.15+.055*f*(emissiveWarm+emissiveBlue));
      rgb[k]=255*(1-Math.exp(-E*exposure));
    }
    const lum=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722,sat=.73+.54*p.saturation;const at=i*4;
    out[at]=clamp(lum+(rgb[0]-lum)*sat,0,255);
    out[at+1]=clamp(lum+(rgb[1]-lum)*sat,0,255);
    out[at+2]=clamp(lum+(rgb[2]-lum)*sat,0,255);
    out[at+3]=Math.round(255*opacity);
  }
  ctx.putImageData(image,0,0);
  return {canvas,left:mask.left,baseline:mask.baseline,fontAscent:mask.fontAscent,fontDescent:mask.fontDescent};
}
