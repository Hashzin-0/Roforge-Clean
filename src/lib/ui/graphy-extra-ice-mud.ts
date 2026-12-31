import type { FireRaster } from "./graphy-fire-renderer";
import { glyphMask, deformMask, insideDistance, pixelsOf } from "./graphy-shape";
import { variantRaster, clamp, smooth, shapeNoise, shapeHash, type VariantSlot, type VariantPixel } from "./graphy-variant-kernel";
import { graphyParam, type GraphyVariantOptions } from "./graphy-variant-options";

type RGBA=[number,number,number,number];
type Controls=ReturnType<typeof controls>;
function controls(options?:GraphyVariantOptions){
  return {
    grain:graphyParam(options,"grain"),fracture:graphyParam(options,"fracture"),
    relief:graphyParam(options,"relief"),density:graphyParam(options,"density"),
    flow:graphyParam(options,"flow"),detail:graphyParam(options,"detail"),
    clarity:graphyParam(options,"clarity"),reflection:graphyParam(options,"reflection"),
    transmission:graphyParam(options,"transmission"),
  };
}
const gauss=(x:number,w:number)=>Math.exp(-Math.pow(x/w,2));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const fbm=(x:number,y:number,s:number)=>shapeNoise(x+s,y)*.58+shapeNoise(x*2.03+s+11,y*2.09)*.28+shapeNoise(x*4.13+s-17,y*4.09)*.14;
function blank(w:number,h:number){
  const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});if(!ctx)throw new Error("Canvas indisponível.");
  return {canvas,ctx};
}
/** Finite cellular field. The shared edges are genuine closest-site
 * separations (desiccation cracks or crystal joints), not a tiled image. */
function cell(u:number,v:number,frequency:number,seed:number){
  const x=u*frequency+.14*Math.sin(v*13+seed),y=v*frequency+.14*Math.cos(u*11-seed);
  let a=1e8,b=1e8,dx=0,dy=0,g=0;
  const ix=Math.floor(x),iy=Math.floor(y);
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
    const k=ix+i,l=iy+j,xx=x-k-.14-.72*shapeHash(k+seed,l),yy=y-l-.14-.72*shapeHash(k,l-seed);
    const d=xx*xx+yy*yy;
    if(d<a){b=a;a=d;dx=xx;dy=yy;g=shapeHash(k+seed,l+31);}
    else if(d<b)b=d;
  }
  return {margin:Math.sqrt(b)-Math.sqrt(a),radius:Math.sqrt(a),dx,dy,g};
}
function signed(c:HTMLCanvasElement){
  const p=pixelsOf(c),d=insideDistance(p,c.width,c.height),q=p.slice();
  for(let i=3;i<q.length;i+=4)q[i]=255-q[i];
  const out=insideDistance(q,c.width,c.height);
  for(let i=0;i<d.length;i++)if(d[i]===0)d[i]=-out[i];
  return {p,d};
}
function sculpt(c:HTMLCanvasElement,fn:(x:number,y:number,d:number,a:number)=>number){
  const {canvas,ctx}=blank(c.width,c.height),{p,d}=signed(c),im=ctx.createImageData(c.width,c.height);
  for(let y=1;y<c.height-1;y++)for(let x=1;x<c.width-1;x++){
    const i=y*c.width+x,k=i*4,a=clamp(fn(x,y,d[i],p[k+3]/255));if(a<.002)continue;
    im.data[k]=im.data[k+1]=im.data[k+2]=255;im.data[k+3]=a*255;
  }
  ctx.putImageData(im,0,0);return canvas;
}
function edgeAt(src:Uint8ClampedArray,w:number,h:number,x:number,bottom:boolean){
  const ix=Math.round(clamp(x,1,w-2));
  if(bottom){for(let y=h-2;y>0;y--)if(src[(y*w+ix)*4+3]>160)return y;}
  else for(let y=1;y<h-1;y++)if(src[(y*w+ix)*4+3]>160)return y;
  return -1;
}
function anchors(c:HTMLCanvasElement,g:ReturnType<typeof glyphMask>,size:number,seed:number,bottom:boolean,step:number){
  const src=pixelsOf(c),result:{x:number;y:number;rand:number;sign:number}[]=[];
  let n=0;
  for(let x=g.left+size*.05;x<c.width-size*.12;x+=size*step*(.68+.58*shapeHash(++n,seed))){
    const a=shapeHash(n,seed+7),px=x+size*(a-.5)*.045,y=edgeAt(src,c.width,c.height,px,bottom);
    if(y<0)continue;
    const y1=edgeAt(src,c.width,c.height,px-size*.012,bottom),y2=edgeAt(src,c.width,c.height,px+size*.012,bottom);
    if(y1<0&&y2<0)continue;
    result.push({x:px,y,rand:a,sign:shapeHash(n,seed+11)>.5?1:-1});
  }
  return result;
}
function roundedUnion(c:HTMLCanvasElement,r:number){
  const {canvas,ctx}=blank(c.width,c.height);
  ctx.filter=`blur(${Math.max(.7,r)}px)`;ctx.drawImage(c,0,0);ctx.filter="none";
  const im=ctx.getImageData(0,0,c.width,c.height);
  for(let i=0;i<im.data.length;i+=4)im.data[i+3]=Math.round(255*smooth((im.data[i+3]/255-.25)/.49));
  ctx.putImageData(im,0,0);return canvas;
}
/** Viscous mud accumulates where its mass is supported, pulling a thick,
 * tapering neck under gravity. Its granular fraction makes the bulb
 * asymmetric and matte, unlike polished water drops. */
function mudRun(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,h:number,lean:number){
  ctx.beginPath();ctx.moveTo(x-r*1.8,y-r*.67);
  ctx.bezierCurveTo(x-r*.91,y+h*.25,x+lean-r*.27,y+h*.44,x+lean-r*.61,y+h*.74);
  ctx.bezierCurveTo(x+lean-r*1.01,y+h*1.06,x+lean+r*.68,y+h*1.18,x+lean+r*.88,y+h*.75);
  ctx.bezierCurveTo(x+lean+r*.55,y+h*.42,x+r*.65,y+h*.16,x+r*1.52,y-r*.52);
  ctx.closePath();ctx.fill();
}
function mudFan(ctx:CanvasRenderingContext2D,x:number,y:number,dir:number,r:number,len:number,seed:number){
  ctx.save();ctx.translate(x,y);ctx.scale(dir,1);ctx.fillStyle="#fff";
  ctx.beginPath();ctx.moveTo(-r,r*.5);
  ctx.bezierCurveTo(-r*.33,-len*.56,len*.32,-len*.93,len*.82,-len*.72);
  ctx.bezierCurveTo(len*.99,-len*.51,len*.57,-len*.36,len*.35,-len*.34);
  ctx.bezierCurveTo(len*.74,-len*.28,len*.62,-len*.11,len*.25,-len*.08);
  ctx.bezierCurveTo(r*.76,.1*r,r*.62,r,r*.96,r*.5);
  ctx.fill();
  // Satellite only at the end of the thrown slurry, following a continuous
  // ballistic fan; not a background stamp repeated along the lettering.
  if(seed>.31){
    ctx.beginPath();ctx.ellipse(len*(.99+seed*.12),-len*(.87+seed*.09),r*(.20+.41*seed),r*.35,-.64,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
}
function mudGeometry(text:string,font:string,size:number,slot:VariantSlot,k:Controls){
  const g=glyphMask(text,font,size,.39,.46,.30),seed=43+slot*17;
  let c=g.canvas;
  const flow=.45+k.flow*1.1;
  switch(slot){
    case 1: // heavy, smooth saturated slurry with broad spread footing
      c=sculpt(c,(x,y,d)=>{
        const u=x/size,v=y/size,n=fbm(u*5.1,v*4,seed);
        const lower=clamp((y-(g.baseline-size*.31))/(size*.40));
        return smooth((d+size*(.016+.035*n+.019*lower*k.density)+.8)/1.75);
      });
      c=roundedUnion(c,size*.013);break;
    case 2: // coarse clods push out actual rolling silhouettes and recesses
      c=sculpt(c,(x,y,d)=>{
        const u=x/size,v=y/size,n=cell(u,v,6+k.grain*7,seed);
        const heave=(.45-n.radius)*size*.069;
        return smooth((d+heave+size*.013+1)/2.1);
      });break;
    case 3: // shear and splatter: an inertial dirty sheet leaves fans behind
      c=deformMask(c,(x,y)=>[x-size*.135*flow*((y-g.baseline)/size+.40),y+size*.027*Math.sin(x/size*8+seed)]);
      {const ctx=c.getContext("2d")!;ctx.fillStyle="#fff";
       for(const {x,y,rand,sign} of anchors(c,g,size,seed,false,.28))
         if(y>size*.08)mudFan(ctx,x,y+size*.02,sign,size*(.027+.027*rand),Math.min(y*.61,size*(.13+.18*rand)*flow),rand);}
      c=roundedUnion(c,size*.009);break;
    case 4: // gravity driven runoff develops long local channels and hanging necks
      c=deformMask(c,(x,y)=>[x+size*.042*flow*Math.sin((y-g.baseline)/size*9+x/size*3),y-size*.038*flow*Math.sin(x/size*6)]);
      {const ctx=c.getContext("2d")!;ctx.fillStyle="#fff";
       for(const {x,y,rand,sign} of anchors(c,g,size,seed,true,.24)){
         const length=Math.min((c.height-y-2)*.8,size*(.10+.28*rand)*flow);
         if(length>size*.045)mudRun(ctx,x,y-size*.013,size*(.020+.046*rand),length,sign*size*.041*rand);
       }}
      c=roundedUnion(c,size*.013);break;
    case 5: // shrink and separate under desiccation; polygonal fracture opens
      c=sculpt(c,(x,y,d,a)=>{
        if(d<-.8)return a;
        const q=cell(x/size,y/size,7+k.grain*8,seed),gap=.026+.055*k.fracture;
        const chip=(q.g-.5)*size*.019;
        const plates=smooth((q.margin-gap)/.036);
        return smooth((d+chip+.6)/1.5)*plates;
      });break;
    case 6: // thin wet deposit connects irregular shallow pools to the letter
      c=sculpt(c,(x,y,d)=>{
        const u=x/size,v=y/size,lower=clamp((y-(g.baseline-size*.23))/(size*.42));
        return smooth((d+size*(.009+.035*fbm(u*3,v*4,seed)+.047*lower)+1)/2);
      });
      {const ctx=c.getContext("2d")!;ctx.fillStyle="#fff";
       for(const {x,y,rand,sign} of anchors(c,g,size,seed,true,.34)){
         const h=size*(.014+.028*rand),w=size*(.08+.07*rand)*flow;
         const py=Math.min(c.height-h-2,y+h*.34);
         ctx.beginPath();ctx.moveTo(x-w,py);
         ctx.bezierCurveTo(x-w*.72,py-h*.28,x-w*.45,py-h*.85,x-w*.18,py-h*.42);
         ctx.bezierCurveTo(x+sign*w*.47,py-h*.58,x+w*.63,py-h*.24,x+w,py+h*.32);
         ctx.bezierCurveTo(x+w*.61,py+h*1.14,x-w*.59,py+h*.83,x-w,py);ctx.fill();
       }}
      break;
  }
  return {canvas:c,baseline:g.baseline,left:g.left,fontAscent:g.fontAscent,fontDescent:g.fontDescent};
}

function chipSilhouette(c:HTMLCanvasElement,size:number,seed:number,k:Controls){
  return sculpt(c,(x,y,d)=>{
    const q=cell(x/size,y/size,5+k.detail*5,seed),bump=(q.g-.5)*size*(.018+.026*k.fracture);
    return smooth((d+bump+.8)/1.65);
  });
}
/** Frost grows attached to the existing crystal surface in 60/120° branches.
 * Deterministic seeds and outward normals ensure genuine dendritic
 * geometry instead of scattering premade snowflake sprites. */
function frostBranches(c:HTMLCanvasElement,size:number,seed:number,k:Controls){
  const {p,d}=signed(c),ctx=c.getContext("2d")!,w=c.width,h=c.height;
  const step=Math.max(2,Math.round(size*(.032+.013*(1-k.detail))));
  ctx.fillStyle="#fff";ctx.strokeStyle="#fff";ctx.lineCap="round";
  for(let y=2;y<h-2;y+=step)for(let x=2;x<w-2;x+=step){
    const i=y*w+x;if(p[i*4+3]<125||d[i]>step*1.4||d[i]<.4)continue;
    const rand=shapeHash(x+seed,y);if(rand<.21)continue;
    const gx=d[i-1]-d[i+1],gy=d[i-w]-d[i+w],a=Math.atan2(gy,gx);
    const angle=Math.round(a/(Math.PI/3))*(Math.PI/3),r=size*(.021+.075*rand)*(.65+.7*k.detail);
    const ex=x+Math.cos(angle)*r,ey=y+Math.sin(angle)*r;
    if(ex<2||ey<2||ex>w-2||ey>h-2)continue;
    ctx.lineWidth=Math.max(.7,size*(.007+.007*rand));
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(ex,ey);ctx.stroke();
    for(const dir of [-1,1]){
      const t=.40+.21*shapeHash(x+seed+dir,y),bx=x+(ex-x)*t,by=y+(ey-y)*t,l=r*(.28+.20*rand);
      const b=angle+dir*Math.PI/3;
      ctx.lineWidth=Math.max(.55,size*.006);ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(bx+Math.cos(b)*l,by+Math.sin(b)*l);ctx.stroke();
    }
  }
}
function icicle(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,len:number,lean:number){
  ctx.fillStyle="#fff";ctx.beginPath();ctx.moveTo(x-r*1.15,y-r*.40);
  ctx.lineTo(x-r*.69,y+len*.27);ctx.lineTo(x+lean-r*.32,y+len*.68);
  ctx.lineTo(x+lean,y+len);ctx.lineTo(x+lean+r*.34,y+len*.65);
  ctx.lineTo(x+r*.79,y+len*.28);ctx.lineTo(x+r*1.12,y-r*.40);ctx.closePath();ctx.fill();
}
function iceGeometry(text:string,font:string,size:number,slot:VariantSlot,k:Controls){
  const g=glyphMask(text,font,size,.34,.48,.31),seed=131+slot*29;
  let c=g.canvas;
  switch(slot){
    case 1: // solid crystalline clear block, planar bevel
      c=sculpt(c,(_x,_y,d)=>smooth((d+size*.010+1)/1.65));break;
    case 2: // many sharp external cut planes and chiseled corners
      c=chipSilhouette(c,size,seed,k);break;
    case 3: // dendritic frost accretes along the actual glyph boundaries
      c=sculpt(c,(x,y,d)=>{
        const n=fbm(x/size*23,y/size*22,seed);
        return smooth((d+size*(.013+.033*n)+1)/1.7);
      });frostBranches(c,size,seed,k);break;
    case 4: // compressed strata shear into jagged glacial layers
      c=deformMask(c,(x,y)=>[x+size*(.033*Math.sin((y-g.baseline)/size*14)+.065*Math.sin(y/size*4+seed)),y+size*.035*Math.sin(x/size*5)]);
      c=chipSilhouette(c,size,seed,k);break;
    case 5: // split, displaced fragments at their shared joint
      c=deformMask(c,(x,y)=>{
        const q=cell(x/size,y/size,6+k.detail*4,seed),f=(.014+.021*k.fracture)*size;
        return [x+f*Math.sin(q.g*22),y+f*Math.cos(q.g*19)];
      });
      c=sculpt(c,(x,y,d,a)=>{
        if(d<-.6)return a;
        const q=cell(x/size,y/size,6+k.detail*4,seed),gap=.010+.045*k.fracture;
        // Keep some fracture as opaque material; let only wider separations
        // reveal the background. The rest shade as internal ice fissures.
        return a*(q.g>.38?smooth((q.margin-gap)/.031):.78+.22*smooth(q.margin/.045));
      });break;
    case 6: // frozen gravity, long tapering icicles in a continuous shelf
      c=chipSilhouette(c,size,seed,k);
      {const ctx=c.getContext("2d")!;
       for(const {x,y,rand,sign} of anchors(c,g,size,seed,true,.19)){
         const len=Math.min(c.height-y-3,size*(.093+.32*rand)*(.72+.5*k.relief));
         if(len>size*.043)icicle(ctx,x,y-size*.009,size*(.012+.025*rand),len,size*.018*sign*rand);
       }}
      break;
  }
  return {canvas:c,baseline:g.baseline,left:g.left,fontAscent:g.fontAscent,fontDescent:g.fontDescent};
}
function nrm(x:number,y:number,z=1){
  const n=Math.hypot(x,y,z)||1;return {nx:x/n,ny:y/n,nz:z/n};
}
function facets(u:number,v:number,frequency:number,seed:number){
  const a=(u*.866-v*.5)*frequency,b=(u*.5+v*.866)*frequency;
  const i=Math.floor(a),j=Math.floor(b),s=a-i,t=b-j,h=(x:number,y:number)=>shapeHash(x+seed,y-seed)-.5;
  const a0=h(i,j),b0=h(i+1,j),c0=h(i,j+1),d0=h(i+1,j+1);
  const dx=s+t<1?b0-a0:d0-c0,dy=s+t<1?c0-a0:d0-b0;
  return [dx*.866+dy*.5,-dx*.5+dy*.866] as const;
}
function noiseGradient(u:number,v:number,f:number,seed:number){
  return [fbm(u*f+.22,v*f,seed)-fbm(u*f-.22,v*f,seed),fbm(u*f,v*f+.22,seed)-fbm(u*f,v*f-.22,seed)] as const;
}
function mudShade(p:VariantPixel,size:number,slot:VariantSlot,k:Controls):RGBA{
  const {u,v,d,a}=p,seed=43+slot*17,grain=10+45*k.grain;
  const broad=fbm(u*5,v*5,seed),micro=fbm(u*grain,v*grain,seed+7),edge=1-smooth(d/(size*.054));
  let nx=p.nx*edge*1.9,ny=p.ny*edge*1.9,water=.62,rough=.50,r=77,g=42,b=21,crack=0,layers=0;
  const slope=noiseGradient(u,v,slot===2?8:grain*.4,seed);
  nx+=slope[0]*(.7+k.relief);ny+=slope[1]*(.7+k.relief);
  switch(slot){
    case 1:water=.84;rough=.29;r=58;g=32;b=18;break;
    case 2:{const q=cell(u,v,6+k.grain*7,seed);nx+=q.dx*1.2;ny+=q.dy*1.2;crack=gauss(q.margin,.065)*.55;
      water=.23;rough=.81;r=104;g=65;b=32;break;}
    case 3:water=.73;rough=.40;r=70;g=44;b=25;
      nx+=.22*Math.cos(u*23-v*16);ny+=.21*Math.sin(u*23-v*16);break;
    case 4:water=.85;rough=.31;r=67;g=39;b=19;
      layers=gauss(Math.sin(u*27+.63*Math.sin(v*5)),.25);nx+=.43*Math.cos(u*27+v*1.3);ny+=.14*Math.cos(v*9);break;
    case 5:{const q=cell(u,v,7+k.grain*8,seed);nx+=q.dx*.78;ny+=q.dy*.82;crack=gauss(q.margin,.11)*(.7+.3*k.fracture);
      water=.04;rough=.95;r=153+q.g*25;g=102+q.g*18;b=61+q.g*12;break;}
    case 6:water=.58+.30*broad;rough=.22+.28*micro;r=69;g=49;b=28;
      layers=gauss(Math.sin(v*28+4*Math.sin(u*4)),.21);ny+=.31*Math.sin(v*28+Math.sin(u*4));break;
  }
  water=clamp(water+(k.density-.5)*.48);rough=clamp(rough+(1-k.density)*.08,0,1);
  const n=nrm(nx,ny),light=clamp(.58-.30*n.nx-.40*n.ny);
  const rx=2*n.nz*n.nx,ry=2*n.nz*n.ny;
  const wetGloss=gauss(rx+.28,.15+rough*.32)*gauss(ry+.44,.17+rough*.32)*water;
  const puddleRim=gauss(d/Math.max(1,size*.026)-.82,.40)*clamp(.46-n.ny*.36-n.nx*.19);
  const gleam=water*(gauss(ry+.31+rx*.32,.08+rough*.18)*(.30+.34*broad)+wetGloss*.82+puddleRim*.36);
  const sediment=(.66+.40*light+.25*broad+(micro-.5)*(.14+.47*k.detail))*(1-crack*.71);
  const grit=(shapeHash(p.x,p.y)-.5)*(2+11*k.grain)*(1-water*.75);
  return [r*sediment+gleam*139+layers*14*water+grit,
    g*sediment+gleam*130+layers*10*water+grit,
    b*sediment+gleam*117+layers*8*water+grit,a];
}
function iceShade(p:VariantPixel,size:number,slot:VariantSlot,k:Controls):RGBA{
  const {u,v,d,a}=p,seed=131+slot*29;
  const edge=1-smooth(d/(size*(slot===1?.041:slot===2?.055:.063)));
  const broad=fbm(u*4.1,v*4.4,seed),fine=fbm(u*(16+25*k.detail),v*(16+25*k.detail),seed+13);
  let nx=p.nx*edge*2.55,ny=p.ny*edge*2.55,rough=.075,white=.08,deep=.35,fracture=0,glow=0;
  const q=facets(u,v,slot===2?5+9*k.detail:13,seed);
  switch(slot){
    case 1: // clear ice block, polish and broad geometric face
      nx+=.04*Math.sin(u*4);ny+=.05*Math.cos(v*4);white=.10;deep=.31;break;
    case 2: // crisp facet normals of a continuous triangular height mesh
      nx+=q[0]*1.9;ny+=q[1]*1.9;white=.16;deep=.40;rough=.035;break;
    case 3: // frost has many air interfaces and rough white scattering
      nx+=q[0]*.63;ny+=q[1]*.63;white=.71+.18*fine;deep=.07;rough=.36;
      glow=(fine>.77?1:.0)*.12;break;
    case 4: // deep blue compressed strata with curved intrusions
      {const layer=v*18+Math.sin(u*4)*1.7+Math.sin(u*12)*.3;
      nx+=.21*Math.cos(layer);ny+=.50*Math.cos(layer);white=.09+gauss(Math.sin(layer),.16)*.35;
      deep=.77;rough=.13;glow=gauss(Math.sin(layer),.13)*.18;break;}
    case 5: // crack surfaces: internal pale reflective face and darker gaps
      {const c=cell(u,v,6+k.detail*4,seed);nx+=(c.g-.5)*1.15;ny+=Math.sin(c.g*9)*.38;
      fracture=gauss(c.margin,.025+.035*k.fracture);white=.10+fracture*.64;deep=.35+c.g*.24;rough=.12;break;}
    case 6: // anisotropic internal streaking inside the frozen hanging body
      nx+=.39*Math.cos(u*29+.33*Math.sin(v*5));ny+=.05*Math.cos(v*7);
      white=.11+.11*fine;deep=.34;rough=.06;glow=gauss(Math.sin(u*29+v*.9),.12)*.19;break;
  }
  const relief=.55+.9*k.relief,n=nrm(nx*relief,ny*relief);
  const rx=2*n.nz*n.nx,ry=2*n.nz*n.ny,nz=n.nz;
  const F=.018+.982*(1-nz)**5;
  // Ice-Ih visible refractive index ~1.31. Thick clear ice preferentially
  // transmits blue; frost scatters broadband light at air interfaces.
  const thickness=clamp(d/(size*.1))*deep*(.6+.8*k.transmission);
  const reflect=gauss(ry+.45+rx*.23,.075+rough*.36)*smooth((.70-rx)*1.3)+gauss(rx+.46,.29)*gauss(ry+.46,.24)*.32;
  const inner=gauss(ry-.39,.15)*gauss(rx-.24,.45)*.21;
  const rim=gauss(d/Math.max(1,size*.018)-.78,.46)*clamp(.48-n.ny*.31-n.nx*.22);
  const caustic=slot===1?gauss(Math.sin(u*9-v*5+.72*Math.sin(v*6)),.15)*smooth(d/(size*.023+1))*.17:0;
  const glint=clamp((reflect*.74+inner+F*.89+rim*(slot===1?.65:.35)+caustic+fracture*.44+glow)*(.45+1.1*k.reflection));
  const sky=.53+.27*broad+.17*(1-n.ny);
  const scatter=clamp(white*(.80+.30*fine));
  const rr=60*sky*Math.exp(-2.15*thickness)+43,gg=143*sky*Math.exp(-.63*thickness)+47,bb=207*sky*Math.exp(-.15*thickness)+35;
  const opacity=slot===3?clamp(.80+scatter*.17):
    clamp((.48+scatter*.30+F*.73+rim*.31+glint*.45+fracture*.22)*(1.30-.60*k.clarity),.19,1);
  return [mix(mix(rr,235,scatter),255,glint),mix(mix(gg,248,scatter),255,glint),mix(mix(bb,255,scatter),255,glint),a*opacity];
}
export function renderIceMudVariant(base:FireRaster,id:string,slot:VariantSlot,size:number,text:string,font:string,options?:GraphyVariantOptions):FireRaster {
  const k=controls(options);
  if(id==="mud")return variantRaster(mudGeometry(text,font,size,slot,k),size,{normalRadius:slot===5?.009:.015,shade:p=>mudShade(p,size,slot,k)});
  if(id==="ice")return variantRaster(iceGeometry(text,font,size,slot,k),size,{normalRadius:slot===3?.008:slot===1?.014:.011,shade:p=>iceShade(p,size,slot,k)});
  return base;
}

/* Six independent studies of real muddy materials. Visual reference:
 * ambientCG Ground025 (wet clay), Ground083 (wet river sediment), Poly
 * Haven mud_cracked_dry_riverbed_002 (curled desiccated plates), USGS
 * OF12-1204 p30 (cohesive debris flow), USGS 2001 Peru deposits (laminae).
 * The geometry and the micro-height field are synthesized, not pasted
 * photographs. Viscoplastic arrest is a visual model, not a fluid solver. */
/** Cohesive descending lobes share the same curved drainage paths in the
 * silhouette and the height field. Adjacent catchments overlap; the lobe
 * width and hanging depth are independent. There are no detached particles
 * or replicated teardrop shapes. */
function runoffSampler(seed:number,k:Controls){
  const pitch=.174+.035*(1-k.density),params=new Map<number,{r:number;q:number;b:number;w:number}>();
  const rows=new Map<number,Map<number,number>>();
  return (u:number,v:number)=>{
    const i=Math.floor(u/pitch);let row=rows.get(v);
    if(!row){row=new Map();rows.set(v,row);}
    let crest=0,depth=0,groove=0,rim=0;
    for(let j=i-1;j<=i+1;j++){
      let p=params.get(j);
      if(!p){
        const r=shapeHash(j+seed,31),q=shapeHash(j+seed,53),b=shapeHash(j+seed,91);
        p={r,q,b,w:pitch*(.28+.24*b)*(.84+.24*k.density)};params.set(j,p);
      }
      const {r,q,b,w}=p;let cx=row.get(j);
      if(cx===undefined){
        // Curved streamlines remain vertical overall; only local bends vary.
        const meander=.024*Math.sin(v*4.4+r*6.28)+.024*(fbm(j*.49,v*2.7,seed)-.5);
        cx=(j+.5+(q-.5)*.49)*pitch+meander;row.set(j,cx);
      }
      const x=(u-cx)/w,f=gauss(x,1.0);
      crest=Math.max(crest,f);depth=Math.max(depth,f*(.080+.219*r*r));
      groove=Math.max(groove,gauss(Math.abs(x)-(1.03+.20*q),.28+.13*k.fracture)*(.46+.54*r));
      rim=Math.max(rim,gauss(x+.35,.54)*(.58+.42*b));
    }
    return {crest,depth,groove,rim};
  };
}
function runoffSilhouette(c:HTMLCanvasElement,g:ReturnType<typeof glyphMask>,size:number,seed:number,k:Controls){
  const top=g.baseline-size*.73,flow=.55+k.flow*.9,bulk=.66+k.density*.68,laneAt=runoffSampler(seed,k);
  // Broad viscous body sags before its free undersides extend. The font
  // remains legible but its silhouette no longer has straight cut edges.
  c=deformMask(c,(x,y)=>{
    const u=(x-g.left)/size,v=(y-top)/size,lane=laneAt(u,v);
    const q=fbm(u*6,v*3.4,seed)-.5;
    const sag=(.016+.044*lane.crest+.020*q)*flow*smooth((v+.22)/.87);
    return [x+size*(.025*Math.sin(u*8.9+v*3.5)+.032*q)*flow,y-size*sag];
  });
  c=sculpt(c,(x,y,d)=>{
    if(d < -size*.032-2)return 0;
    const u=(x-g.left)/size,v=(y-top)/size,lane=laneAt(u,v);
    const swell=.009+.010*lane.crest+.020*(fbm(u*9,v*4.7,seed+17)-.5);
    return smooth((d+size*bulk*swell+1)/2.3);
  });
  // Advect each vertically connected run of solid clay down to a rounded
  // gravity lobe. Interior ledges (for example the top of an A's counter)
  // drain too, but cannot fill the aperture. The extension follows a
  // continuous field across neighboring columns instead of adding stamps.
  const w=c.width,h=c.height,{canvas,ctx}=blank(w,h);
  ctx.drawImage(c,0,0);
  const im=ctx.getImageData(0,0,w,h),data=im.data;
  for(let x=1;x<w-1;x++){
    const runs:{first:number;last:number}[]=[];let first=-1;
    for(let y=1;y<h-1;y++){
      const solid=data[(y*w+x)*4+3]>144;
      if(solid&&first<0)first=y;
      if(!solid&&first>=0){runs.push({first,last:y-1});first=-1;}
    }
    if(first>=0)runs.push({first,last:h-2});
    for(let j=0;j<runs.length;j++){
      const {first:y0,last:y1}=runs[j],thickness=y1-y0+1;
      if(thickness<size*.009)continue;
      const next=runs[j+1]?.first??h-1,space=next-y1-1;
      const u=(x-g.left)/size,v=(y1-top)/size,lane=laneAt(u,v);
      const volume=smooth(thickness/(size*.081));
      const drift=fbm(u*7,v*2,seed+29)-.5;
      const limit=space*(j+1<runs.length?.29:.88);
      const length=Math.min(limit,size*(.012+lane.depth*(.70+.30*volume)+drift*.014)*flow*bulk*volume);
      if(length<.75)continue;
      for(let y=y1;y<=Math.min(h-2,Math.ceil(y1+length+.8));y++){
        const i=(y*w+x)*4,a=255*smooth((y1+length+.9-y)/1.7);
        if(a>data[i+3]){data[i]=data[i+1]=data[i+2]=255;data[i+3]=a;}
      }
    }
  }
  ctx.putImageData(im,0,0);
  return roundedUnion(canvas,size*.027);
}
function mudStudyGeometry(text:string,font:string,size:number,slot:VariantSlot,k:Controls):FireRaster{
  if(slot===5)return mudGeometry(text,font,size,5,k); // user liked this exact silhouette
  const g=glyphMask(text,font,size,.42,.49,.36),top=g.baseline-g.ascent,flow=.55+k.flow*.9,bulk=.66+k.density*.68;
  const seed=337+slot*101;let c=g.canvas;
  switch(slot){
    case 1: {
      // Thick raw clay molded into letters, plastically compressed in
      // uneven rolls. Broad, low thumb-dents vary the real contour.
      c=deformMask(c,(x,y)=>{
        const u=(x-g.left)/size,v=(y-top)/size,m=fbm(u*4.1,v*3.5,seed)-.5;
        return [x-size*flow*(.031*Math.sin(v*5.9+u*4.3)+m*.051),y-size*bulk*(.020*Math.sin(u*8.3-v*1.7)+m*.035)];
      });
      c=sculpt(c,(x,y,d)=>{
        const u=(x-g.left)/size,v=(y-top)/size,q=fbm(u*6.2,v*5.1,seed+17)-.5;
        const compression=gauss(Math.sin(u*9.8+v*5.1+q*2.7),.22);
        const swelling=.014+q*.084+.021*Math.sin(u*7-v*4)-compression*.018*k.relief;
        return smooth((d+size*bulk*swelling+.9)/1.84);
      });c=roundedUnion(c,size*.014);break;
    }
    case 2:{
      // Sticky clods have rounded irregular cap volumes, separated by
      // shallow muddy contacts rather than brittle dry polygon plates.
      c=sculpt(c,(x,y,d)=>{
        const uu=x/size,vv=y/size,w=fbm(uu*5,vv*5,seed)-.5;
        const q=cell(uu+w*.10,vv+w*.07,5.8+k.grain*5.5,seed),cap=clamp(1-q.radius/.74);
        const rim=(cap-.27)*size*.056+(q.g-.5)*size*.023+w*size*.033;
        const seam=.012+.018*k.fracture;
        const contact=.88+.12*smooth((q.margin-seam)/.044);
        const cut=smooth((d+rim+.8)/1.78);
        // The continuous clay matrix occupies the space between clods.
        // Only the very outer profile is chipped, never an internal void.
        return cut*(d>size*.010?1:contact);
      });
      // A few attached secondary lumps in the rolled silhouette: unlike
      // isolated repeated stamps they intersect the original clay mass.
      const ctx=c.getContext("2d")!;ctx.fillStyle="#fff";
      const src=pixelsOf(c),w=c.width,h=c.height;
      for(const {x,y,rand,sign} of anchors(c,g,size,seed,true,.19)){
        if(rand<.51)continue;
        const r=size*(.019+.018*rand)*bulk,cy=y-r*.65,cx=x+sign*r*.29;
        if(edgeAt(src,w,h,cx,true)<0)continue;
        ctx.beginPath();ctx.moveTo(cx-r,cy);
        ctx.bezierCurveTo(cx-r*.92,cy-r*.76,cx+r*.21,cy-r*.94,cx+r*.74,cy-r*.34);
        ctx.bezierCurveTo(cx+r*1.16,cy+r*.31,cx+r*.30,cy+r*.83,cx-r*.47,cy+r*.54);
        ctx.bezierCurveTo(cx-r*.94,cy+r*.41,cx-r*1.2,cy+r*.09,cx-r,cy);ctx.fill();
      }break;
    }
    case 3:{
      // Revolved sludge accumulates in a curved shear sheet. The inverse
      // map rotates a neighborhood around individually placed flow centers.
      c=deformMask(c,(x,y)=>{
        const u=(x-g.left)/size,v=(y-top)/size,block=Math.floor(u/.66);
        const cx=(block+.43+.13*shapeHash(block,seed))*.66,cy=.32+.25*shapeHash(block,seed+21);
        const dx=u-cx,dy=v-cy,rr=dx*dx+dy*dy,dir=block%2?1:-1;
        const theta=dir*flow*.60*Math.exp(-rr/.080),s=Math.sin(theta),co=Math.cos(theta);
        const shear=(fbm(u*4,v*4,seed)-.5)*.057;
        return [g.left+size*(cx+dx*co-dy*s+.091*flow*(v-.45)+shear),top+size*(cy+dx*s+dy*co+.029*Math.sin(u*7+v*3))];
      });
      c=sculpt(c,(x,y,d)=>{
        const u=(x-g.left)/size,v=(y-top)/size,f=fbm(u*5,v*5,seed+9)-.5;
        const crest=.5+.5*Math.cos(v*7.9-u*5+f*3.7);
        return smooth((d+size*(.010+.035*crest+.062*f)*bulk+.9)/1.8);
      });c=roundedUnion(c,size*.010);break;
    }
    case 4:
      c=runoffSilhouette(c,g,size,seed,k);break;
    case 6:{
      // Cohesive river-bank layers settle at different thicknesses. Sheared
      // laminae change the silhouette and leave erosion notches, not tiles.
      c=deformMask(c,(x,y)=>{
        const u=(x-g.left)/size,v=(y-top)/size,warp=fbm(u*3,v*3,seed)*.62;
        const ph=v*(14.5+3.0*(fbm(u*2.7,v*1.9,seed+12)-.5))+Math.sin(u*4.4)*.42+warp,i=Math.floor(ph),t=ph-i;
        const slip=(shapeHash(i,seed)-.5)*size*.045*flow;
        return [x-slip*(.65+.35*Math.sin(t*Math.PI)),y+size*.023*Math.sin(u*5.5+v*2.9)];
      });
      c=sculpt(c,(x,y,d)=>{
        const u=(x-g.left)/size,v=(y-top)/size,lam=v*(14.5+3.0*(fbm(u*2.7,v*1.9,seed+12)-.5))+Math.sin(u*5)*.61+fbm(u*2.7,v*4,seed)*1.1;
        const i=Math.floor(lam),f=lam-i,shoulder=smooth(Math.min(f,1-f)/.14),erosion=fbm(u*14,v*7,seed+5);
        const shelf=(shapeHash(i,seed)-.5)*size*.039+(shoulder-.46)*size*.011;
        return smooth((d+shelf+(erosion-.5)*size*.033+.8)/1.72);
      });c=roundedUnion(c,size*.006);break;
    }
  }
  return {canvas:c,baseline:g.baseline,left:g.left,fontAscent:g.fontAscent,fontDescent:g.fontDescent};
}
type MudHeight={z:number;albedo:number;rough:number;wet:number;color:number};
function studyField(x:number,y:number,u:number,v:number,d:number,size:number,slot:VariantSlot,k:Controls,laneAt?:ReturnType<typeof runoffSampler>):MudHeight{
  const seed=337+slot*101,cap=1-Math.exp(-Math.max(0,d)/(size*.031)),roughness=9+36*k.grain;
  const broad=fbm(u*4.6,v*4.4,seed)-.5,grit=fbm(u*roughness,v*roughness,seed+17)-.5;
  const speck=shapeHash(x+seed,y)-.5,detail=.48+.96*k.detail,relief=.55+1.15*k.relief;
  let z=cap*size*.064,albedo=.99+.21*broad,wet=.42,rough=.53,color=0;
  switch(slot){
    case 1:{
      // Kneading compresses and raises broad seams in a smooth raw clay
      // matrix; subtle fingertip depressions are nonperiodic, unlike a grid.
      const p=u*8.4+v*5.8+fbm(u*3.7,v*4.3,seed)*3.1;
      const fold=.5+.5*Math.sin(p);
      const crease=gauss(Math.cos(p*.93+.5*Math.sin(v*5)),.13);
      const impressions=gauss(Math.sin(v*8.7-u*2.8+fbm(u*6,v*4,seed+1)*2.4),.12);
      z+=size*cap*(.021*fold-.016*crease-.009*impressions);
      albedo+=fold*.06-crease*.12-impressions*.045;rough=.61;wet=.32+.17*k.density;color=.18;break;
    }
    case 2:{
      const uu=x/size,vv=y/size,w=fbm(uu*5,vv*5,seed)-.5,q=cell(uu+w*.10,vv+w*.07,5.8+k.grain*5.5,seed);
      const round=Math.sqrt(Math.max(0,1-(q.radius/.80)**2)),seam=gauss(q.margin,.068);
      const bump=fbm(u*19,v*19,seed+31)-.5;
      const embedded=cell(uu+w*.04,vv+w*.04,15+k.grain*9,seed+81);
      const crumbs=clamp(1-embedded.radius/.65)*(.40+.60*embedded.g);
      z=size*(round*.043+q.g*.011+bump*.015+cap*.045-seam*.010+crumbs*.007);
      albedo=.87+q.g*.18+round*.10-seam*.12+broad*.14+(crumbs-.3)*.10;rough=.60;wet=.41+q.g*.15;color=q.g*.35;break;
    }
    case 3:{
      const p=u*8+v*12+fbm(u*3,v*4,seed)*4.7;
      const streak=fbm(u*4+Math.sin(p)*.31,v*27+Math.sin(p)*2.4,seed+11);
      const plume=.5+.5*Math.sin(p+streak*2.7),join=gauss(Math.sin(p*.71),.11);
      z+=cap*size*(.018*plume+.011*(streak-.5)-join*.009);
      albedo=.77+.28*plume+streak*.20-join*.06;rough=.32+.18*streak;wet=.68+.14*broad;color=(streak-.45)*.55;break;
    }
    case 4:{
      // The convex free surface rounds at the silhouette. A dense suspended
      // sediment softens glints, while runoff channels preserve a continuous
      // wet film and collect darker mineral grains at their recessed edges.
      const lane=laneAt!(u,v);
      const q=clamp(d/(size*(.047+.016*k.density))),bulge=Math.sqrt(q*(2-q));
      const flowGrain=fbm(u*27+lane.crest*.15,v*6.5,seed+11)-.5;
      const deposits=fbm(u*9,v*13,seed+35)-.5;
      const sediment=fbm(u*38,v*32,seed+57)-.5;
      const torn=gauss(lane.groove-.76,.23)*(.38+.62*k.fracture);
      const z0=size*bulge*(.071+.025*lane.crest+.012*lane.rim-.013*torn+deposits*.026+flowGrain*.007);
      z=z0+size*(grit*.0017+speck*.00020)*detail;
      albedo=.88+.16*lane.crest+.06*lane.rim-.12*torn+.25*deposits+.18*sediment+.15*flowGrain;
      albedo+=grit*(.14+.16*k.detail)+speck*(.021+.040*k.grain);
      rough=.29+.13*torn+.11*sediment+.10*k.grain-.06*deposits;
      wet=.77-.12*torn+.06*lane.rim+.22*deposits;color=-.20+.45*deposits+.25*sediment;
      return {z:z*relief,albedo:clamp(albedo,.19,1.6),rough:clamp(rough+(1-k.density)*.07,.18,.99),wet:clamp(wet+(k.density-.5)*.18),color};
    }
    case 5:{
      // Keep the approved macro-crack alpha EXACTLY. Each remaining plate
      // is a curled clay flake with locally variable thickness, weathered
      // edges and secondary shrinkage fissures inside its solid surface.
      const q=cell(x/size,y/size,7+k.grain*8,43+5*17),dist=q.margin;
      const grainField=fbm(u*38,v*41,seed+31)-.5;
      const weather=fbm(u*12,v*14,seed+67)-.5;
      const rimNoise=fbm(q.dx*7+q.g*13,q.dy*7-q.g*19,seed);
      const phi=q.g*Math.PI*2+.65,co=Math.cos(phi),si=Math.sin(phi);
      const along=q.dx*co+q.dy*si,cross=-q.dx*si+q.dy*co;
      const curlAt=.044+rimNoise*.053;
      const curl=gauss(dist-curlAt,.024+.027*rimNoise)*(.32+.68*rimNoise);
      const mainCrack=1-smooth((dist-.018)/(.083+.024*rimNoise));
      // Sparse secondary cracks start at a parent rim and arrest before
      // crossing the whole plate; the bifurcation is narrower than its trunk.
      const bend=(fbm(q.dx*8+q.g*43,q.dy*8,seed+71)-.5)*.10;
      const trunk=gauss(cross+bend+(q.g-.5)*.14,.014+.014*k.fracture)
        *smooth((along+.36)/.16)*smooth((.18-along)/.16)*(.25+.75*smooth((q.g-.25)/.39));
      const fork=gauss(cross-bend-(along+.075)*.59,.012+.010*k.fracture)
        *smooth((along+.29)/.11)*smooth((.025-along)/.08)*trunk*.58;
      const haircell=cell(u+weather*.013,v+weather*.012,25+13*k.grain,seed+53);
      const hair=gauss(haircell.margin,.013)*smooth((haircell.g-.67)/.30)*(.14+.22*k.detail);
      const micro=fbm(u*83,v*78,seed+5)-.5;
      const pit=gauss(grainField+.37,.11)*smooth((shapeHash(x+seed,y)-.52)/.45);
      const plate=smooth(dist/.16),tilt=(along*.018+cross*.020)*(q.g-.4);
      z=size*(.012+.038*plate+.038*curl+q.g*.024+tilt+grainField*.012*detail
        +micro*.004*detail+cap*.019-trunk*.018-fork*.011-hair*.006-pit*.006);
      albedo=.79+q.g*.19+.10*plate+.17*weather+.16*grainField+.09*micro
        -mainCrack*.33-trunk*.37-fork*.25-hair*.27-pit*.16+curl*.12;
      rough=.96;wet=.008;color=(q.g-.5)*.64+weather*.43+grainField*.20;break;
    }
    case 6:{
      const lam=v*(14.5+3.0*(fbm(u*2.7,v*1.9,seed+12)-.5))+Math.sin(u*5)*.61+fbm(u*2.7,v*4,seed)*1.1;
      const i=Math.floor(lam),t=lam-i,grain=shapeHash(i,seed),rim=Math.sin(t*Math.PI);
      const fine=fbm(u*43,v*13,seed+9)-.5,bank=gauss(t-.06,.093);
      const erosion=fbm(u*9,v*6,seed+37)-.5;
      z=cap*size*.057+size*(.007*rim+.009*grain+.008*fine-.006*bank+erosion*.012);
      albedo=.82+.19*grain+.04*rim-bank*.085+broad*.14+erosion*.13;rough=.68+.14*grain;wet=.20+.30*(1-grain);color=(grain-.5)*1.15;break;
    }
  }
  z+=size*(.0028+.0041*k.grain)*grit*detail+size*.0014*speck*detail;
  albedo+=grit*(.15+.26*k.detail)+speck*(.035+.08*k.grain);
  return {z:z*relief,albedo:clamp(albedo,.19,1.6),rough:clamp(rough+(1-k.density)*.07,.18,.99),wet:clamp(wet+(k.density-.5)*.18),color};
}
const mudStudyPalette:readonly [number,number,number][]=[
  [128,88,60], // raw kneaded iron-rich clay
  [102,76,49], // rich aggregated loam
  [94,76,58],  // turbulence mixes fine grey/brown sediments
  [117,85,58], // warm muddy suspension beneath a wet film
  [165,130,92],// faded dry sediment, varied plate minerals
  [140,116,86],// alluvial laminae
];
/** Render actual height-derived normals, rough wet/dry dielectric response,
 * local recess occlusion and granular albedo. Unlike the original mud
 * shader, specular sheen and clay color do not follow the same noise map. */
function paintMudStudy(g:FireRaster,size:number,slot:VariantSlot,k:Controls):FireRaster{
  const {canvas,width,height}= {canvas:g.canvas,width:g.canvas.width,height:g.canvas.height};
  const src=pixelsOf(canvas),d=insideDistance(src,width,height),length=width*height,hm=new Float32Array(length),tone=new Float32Array(length),roughness=new Float32Array(length),water=new Float32Array(length),mineral=new Float32Array(length);
  const top=g.baseline-size*.73,laneAt=slot===4?runoffSampler(337+slot*101,k):undefined;
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
    const i=y*width+x;if(src[i*4+3]===0)continue;
    const p=studyField(x,y,(x-g.left)/size,(y-top)/size,d[i],size,slot,k,laneAt);
    hm[i]=p.z;tone[i]=p.albedo;roughness[i]=p.rough;water[i]=p.wet;mineral[i]=p.color;
  }
  const {canvas:out,ctx}=blank(width,height),im=ctx.createImageData(width,height),pal=mudStudyPalette[slot-1];
  const rad=Math.max(1,Math.round(size*.007));
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
    const i=y*width+x,a=src[i*4+3];if(!a)continue;
    const z=hm[i],neighbor=(j:number)=>src[j*4+3]>128?hm[j]:Math.max(0,z-size*(slot===5?.032:.011));
    const l=neighbor(y*width+Math.max(0,x-rad)),r=neighbor(y*width+Math.min(width-1,x+rad)),t=neighbor(Math.max(0,y-rad)*width+x),b=neighbor(Math.min(height-1,y+rad)*width+x);
    const n=nrm((l-r)/(rad*2),(t-b)/(rad*2));
    const lambert=clamp(-n.nx*.46-n.ny*.53+n.nz*.71,0,1);
    const recessed=clamp((Math.max(l,r,t,b)-z)/(size*.028))*clamp(1-n.nz*.29);
    const occlusion=1-recessed*(slot===5?.48:.34);
    const diffuse=(.56+.44*lambert)*occlusion;
    const moisture=water[i],rough=roughness[i],rx=2*n.nz*n.nx,ry=2*n.nz*n.ny;
    const broad=gauss(rx+.20,.35+rough*.22)*gauss(ry+.51,.12+rough*.30);
    const reflected=gauss(rx-.33,.23+rough*.28)*gauss(ry-.33,.20+rough*.22)*.32;
    const fresnel=.018+.982*Math.pow(1-n.nz,5);
    // Water film on runoff reflects a narrow, vertically elongated softbox
    // over broader muddy diffusion. No flat white overlay and no changes
    // to the reflectance of the five other approved materials.
    const runoffGlint=slot===4?
      gauss(rx+.29,.13+rough*.20)*gauss(ry+.15,.41)*.35+
      gauss(rx-.41,.18+rough*.16)*gauss(ry-.31,.27)*.14:0;
    const spec=moisture*clamp((broad*.56+reflected+fresnel*.59+runoffGlint)*(.56+k.reflection*.84)*(1-rough*.35),0,slot===4?.93:.70);
    const drift=mineral[i],scale=tone[i]*diffuse,grit=(shapeHash(x+83,y+47)-.5)*(slot===5?14:7)*(.4+k.grain*.8);
    im.data[i*4]=clamp((pal[0]+drift*28)*scale+spec*126+grit,0,255);
    im.data[i*4+1]=clamp((pal[1]+drift*15)*scale+spec*121+grit,0,255);
    im.data[i*4+2]=clamp((pal[2]+drift*6)*scale+spec*114+grit,0,255);
    im.data[i*4+3]=a;
  }
  ctx.putImageData(im,0,0);return {...g,canvas:out};
}
export function renderMudStudy(size:number,text:string,font:string,slot:VariantSlot,options?:GraphyVariantOptions):FireRaster{
  const k=controls(options);return paintMudStudy(mudStudyGeometry(text,font,size,slot,k),size,slot,k);
}
