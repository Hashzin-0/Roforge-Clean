import type { FireRaster } from "./graphy-fire-renderer";
import { deformMask, insideDistance, pixelsOf } from "./graphy-shape";
import { clamp, smooth, shapeNoise, shapeHash, type VariantSlot } from "./graphy-variant-kernel";
import { graphyParam, type GraphyVariantOptions } from "./graphy-variant-options";

type RGB = [number,number,number];
type WaxControls = {flow:number; thickness:number; detail:number; roughness:number; transmission:number; relief:number};
const scale=(value:number,range:number)=>1+(value-.5)*2*range;
type Finish = {body:RGB; shade:RGB; transmitted:RGB; roughness:number; scattering:number};
type Shape = {mask:HTMLCanvasElement; finish:Finish; height:(x:number,y:number,d:number)=>number; depth?:number};

function layer(w:number,h:number) {
  const c=document.createElement("canvas");c.width=w;c.height=h;
  const ctx=c.getContext("2d",{willReadFrequently:true});
  if(!ctx)throw new Error("Canvas indisponível.");
  return {c,ctx};
}
function glyph(base:FireRaster,text:string,font:string,stroke:number) {
  const {c,ctx}=layer(base.canvas.width,base.canvas.height);
  ctx.font=font;ctx.textBaseline="alphabetic";ctx.fillStyle=ctx.strokeStyle="#fff";ctx.lineJoin="round";ctx.lineCap="round";
  if(stroke>0){ctx.lineWidth=stroke;ctx.strokeText(text||"Texto",base.left,base.baseline);}
  ctx.fillText(text||"Texto",base.left,base.baseline);
  return c;
}
/** A continuous union of capillary shapes, without visible stamps or hard
 * circle intersections. Thresholding a smooth field rounds their junctions. */
function union(mask:HTMLCanvasElement,radius:number) {
  const {c,ctx}=layer(mask.width,mask.height);
  ctx.filter=`blur(${Math.max(.65,radius)}px)`;ctx.drawImage(mask,0,0);ctx.filter="none";
  const im=ctx.getImageData(0,0,c.width,c.height);
  for(let k=0;k<im.data.length;k+=4){const a=smooth((im.data[k+3]/255-.32)/.40);im.data[k]=im.data[k+1]=im.data[k+2]=255;im.data[k+3]=a*255;}
  ctx.putImageData(im,0,0);return c;
}
function bounds(mask:HTMLCanvasElement) {
  const w=mask.width,h=mask.height,p=pixelsOf(mask),top=new Int32Array(w),bottom=new Int32Array(w);
  top.fill(h);bottom.fill(-1);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)if(p[(y*w+x)*4+3]>160){top[x]=Math.min(top[x],y);bottom[x]=Math.max(bottom[x],y);}
  return {p,top,bottom,w,h};
}
function mix(a:RGB,b:RGB,t:number):RGB {
  t=clamp(t);return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
}
function round(d:number,r:number) {const t=clamp(d/Math.max(1,r));return Math.sqrt(Math.max(0,1-(1-t)*(1-t)));}

function moldedBlock(base:FireRaster,text:string,font:string,s:number,controls:WaxControls):Shape {
  // A clean cast with flat plateau, rounded mold bevel and an actual sidewall
  // visible beneath the face. No hanging beads on the unheated paraffin.
  const solid=union(glyph(base,text,font,s*.017*scale(controls.thickness,.8)),s*.007);
  const sag=controls.flow-.5;
  const mask=sag===0?solid:deformMask(solid,(x,y)=>[x,y+s*sag*.10*Math.sin(x/s*6)*smooth((y-base.baseline+s*.55)/(s*.55))]);
  return {mask,depth:s*.075,
    finish:{body:[248,235,212],shade:[132,107,82],transmitted:[255,208,140],roughness:.66,scattering:.37},
    height:(_,__,d)=>s*(.077*smooth(d/(s*.034*scale(controls.detail,.55)))+.008*round(d,s*.1))};
}

/** A molten curtain has several connected tributaries, and forms long
 * gravity-driven lobes where the wax leaves a lower stroke. Unlike the
 * other recipes this changes the glyph's volume by adding large sagging
 * masses, and its face has fluid channels continuing into those masses. */
function moltenRunnels(base:FireRaster,text:string,font:string,s:number,controls:WaxControls):Shape {
  const clean=glyph(base,text,font,s*.025*scale(controls.thickness,.8)),{p,top,bottom,w,h}=bounds(clean);
  const {c,ctx}=layer(w,h),flow=layer(w,h);
  ctx.drawImage(clean,0,0);ctx.fillStyle="#fff";
  flow.ctx.lineCap="round";flow.ctx.lineJoin="round";flow.ctx.fillStyle=flow.ctx.strokeStyle="#fff";
  let start=0,n=0;
  while(start<w){
    while(start<w&&bottom[start]<0)start++;
    let end=start;
    while(end<w&&bottom[end]>=0)end++;
    const span=end-start;
    if(span<=0)break;
    const count=Math.min(3,Math.max(1,Math.round(span/(s*.40/scale(controls.detail,.65)))));
    for(let q=0;q<count;q++,n++){
      const t=(q+.25+.5*shapeHash(n,71))/count;
      let x=Math.round(start+span*t),best=-Infinity;
      // Select a long actual solid path where a tributary can originate.
      for(let scan=Math.round(start+span*q/count);scan<start+span*(q+1)/count;scan+=Math.max(1,Math.round(s*.015))){
        if(top[scan]>=h||bottom[scan]<0)continue;
        let contiguous=0;for(let y=top[scan];y<=bottom[scan]&&p[(y*w+scan)*4+3]>120;y++)contiguous++;
        const score=contiguous-Math.abs(scan-x)*.35;
        if(score>best){best=score;x=scan;}
      }
      if(best<2)continue;
      const root=bottom[x],r=Math.min(span*.28,s*(.06+.052*shapeHash(n,42))*scale(controls.thickness,.65));
      const l=Math.min(h-root-4,s*(.16+.26*shapeHash(n,19))*scale(controls.flow,.87));
      if(l<2||r<1)continue;
      const bend=s*(shapeHash(n,82)-.5)*.15*scale(controls.flow,.8);
      // A broad scalloped curtain, neck and accumulated bulb. This is NOT
      // a repeated oval: its width and both sides respond to a supporting stroke.
      ctx.beginPath();ctx.moveTo(x-r*1.45,root-r*.45);
      ctx.bezierCurveTo(x-r*.72,root+l*.13,x+bend*.2-r*.47,root+l*.23,x+bend*.71-r*.42,root+l*.58);
      ctx.bezierCurveTo(x+bend-r*.86,root+l*.89,x+bend-r*.4,root+l,x+bend+r*.20,root+l);
      ctx.bezierCurveTo(x+bend+r*.88,root+l*.97,x+bend+r*.85,root+l*.72,x+bend*.58+r*.49,root+l*.46);
      ctx.bezierCurveTo(x+r*.38,root+l*.15,x+r,root+r*.21,x+r*1.35,root-r*.45);ctx.closePath();ctx.fill();
      flow.ctx.lineWidth=Math.max(2,r*.52);
      flow.ctx.beginPath();flow.ctx.moveTo(x,top[x]+r*.25);
      flow.ctx.bezierCurveTo(x+bend*.66,top[x]+(root-top[x])*.35,x-bend*.23,root-l*.12,x+bend,root+l*.90);
      flow.ctx.stroke();
    }
    start=end+1;
  }
  const mask=deformMask(union(c,s*.016),(x,y)=>{
    const u=x/s,v=(y-base.baseline)/s;
    return [x+s*.024*scale(controls.flow,.85)*Math.sin(v*8+u*2),y+s*.027*scale(controls.flow,.85)*Math.sin(u*5.3+v*4.7)];
  });
  const soft=layer(w,h);soft.ctx.filter=`blur(${Math.max(.8,s*.019)}px)`;soft.ctx.drawImage(flow.c,0,0);
  const relief=pixelsOf(soft.c);
  return {mask,finish:{body:[248,216,161],shade:[87,49,23],transmitted:[255,191,78],roughness:.27,scattering:.82},
    height:(x,y,d)=>s*(.091*round(d,s*.075)+relief[(y*w+x)*4+3]/255*.064*smooth(d/(s*.022)))};
}

/** Actual perforated wax comb, not a hex pattern over a solid text.
 * The enclosed cells are cut through the body. A continuous narrow border
 * survives around counters/strokes; occasional full cells are filled wax. */
function honeycomb(base:FireRaster,text:string,font:string,s:number,controls:WaxControls):Shape {
  const clean=union(glyph(base,text,font,s*.040*scale(controls.thickness,.70)),s*.006);
  const {w,h,p}=bounds(clean),dist=insideDistance(p,w,h);
  const {c,ctx}=layer(w,h);ctx.drawImage(clean,0,0);
  const r=Math.max(2.5,s*.041/scale(controls.detail,.50)),pitchX=Math.sqrt(3)*r,pitchY=r*1.5;
  ctx.globalCompositeOperation="destination-out";ctx.fillStyle="#fff";
  for(let row=0,y=base.baseline-s*.84;y<h-r;y+=pitchY,row++){
    for(let col=0,x=base.left+((row%2)?.5:0)*pitchX;x<w-r;x+=pitchX,col++){
      const ix=Math.round(x),iy=Math.round(y);
      if(ix<2||iy<2||ix>=w-2||iy>=h-2)continue;
      const jitter=shapeHash(col,row),open=r*(.73+.095*jitter)*scale(controls.thickness,-.18);
      if(dist[iy*w+ix]<r*1.06||shapeHash(row,col+39)<.09)continue;
      // Tiny rounded corners: molten hexagonal cells are not mathematically sharp.
      const loosen=(controls.flow-.5)*.22;
      const points=Array.from({length:6},(_,k)=>{
        const a=(k+.5)*Math.PI/3,local=open*(1+loosen*(shapeHash(col*7+k,row)-.5));
        return [x+Math.cos(a)*local,y+Math.sin(a)*local];
      });
      ctx.beginPath();
      for(let k=0;k<6;k++){
        const a=points[(k+5)%6],b=points[k],next=points[(k+1)%6];
        const before=[b[0]*.84+a[0]*.16,b[1]*.84+a[1]*.16],
          after=[b[0]*.84+next[0]*.16,b[1]*.84+next[1]*.16];
        if(k===0)ctx.moveTo(before[0],before[1]);else ctx.lineTo(before[0],before[1]);
        ctx.quadraticCurveTo(b[0],b[1],after[0],after[1]);
      }
      ctx.closePath();ctx.fill();
    }
  }
  ctx.globalCompositeOperation="source-over";
  return {mask:c,depth:s*.019,
    finish:{body:[225,164,55],shade:[105,50,13],transmitted:[255,214,111],roughness:.5,scattering:.75},
    height:(x,y,d)=>s*(.057*round(d,s*.025)+.004*(shapeNoise(x/s*34,y/s*31)-.5)*smooth(d/(s*.012)))};
}

/** Individually tapered, hand-carved wax sticks. A per-component taper,
 * fluted cutter and planar tool facets shape the actual silhouette and
 * relief; there are no melted hanging beads in this variation. */
function carvedTapers(base:FireRaster,text:string,font:string,s:number,controls:WaxControls):Shape {
  const initial=glyph(base,text,font,s*.015*scale(controls.thickness,.8)),{bottom,w}=bounds(initial);
  const mid=new Float32Array(w);
  for(let a=0;a<w;){
    while(a<w&&bottom[a]<0)a++;
    if(a>=w)break;
    let b=a;while(b<w&&bottom[b]>=0)b++;
    const c=(a+b-1)/2;
    for(let k=Math.max(0,a-Math.ceil(s*.09));k<Math.min(w,b+s*.09);k++)mid[k]=c;
    a=b+1;
  }
  const mask=deformMask(initial,(x,y)=>{
    const v=Math.max(0,(base.baseline-y)/s),center=mid[x]||x;
    const taper=1-.14*scale(controls.flow,.82)*clamp(v/.77);
    const tool=s*.007*Math.sin((y/s*28)+(x/s*2))*Math.min(1,v*3);
    return [center+(x-center)/taper+tool,y+s*.007*Math.sin(x/s*19)];
  });
  return {mask,depth:s*.037,
    finish:{body:[235,218,184],shade:[115,85,57],transmitted:[255,216,141],roughness:.63,scattering:.53},
    height:(x,y,d)=>{
      const u=x/s,v=y/s,edge=clamp(d/(s*.031));
      // Longitudinal flutes are carved recesses, with a planar bevel and
      // fine score on transverse blade passes. Their heights illuminate coherently.
      const flute=1-Math.abs(Math.sin(u*39*scale(controls.detail,.6)+v*1.5+shapeNoise(u*3.2,v*3)*1.15))**.58;
      const scrape=shapeNoise(u*22,v*3.1)*.004;
      return s*(.060*round(d,s*.037)+(.020*flute+scrape)*edge);
    }};
}

/** Pressed red sealing wax. A low, spread impression with a broad irregular
 * footprint and a raised rim surrounding deeply pressed lettering. The
 * negative spaces remain transparent, never a red background medallion. */
function pressedSeal(base:FireRaster,text:string,font:string,s:number,controls:WaxControls):Shape {
  const mask=deformMask(union(glyph(base,text,font,s*.055*scale(controls.thickness,.8)),s*.010),(x,y)=>{
    const u=x/s,v=y/s,flow=shapeNoise(u*8.5+2,v*7)-.5;
    return [x+s*scale(controls.flow,.8)*(.06*flow+.015*Math.sin(v*8.5)),y+s*scale(controls.flow,.8)*(.04*(shapeNoise(u*9,v*7)-.5)+.013*Math.sin(u*9.4))];
  });
  return {mask,depth:s*.023,
    finish:{body:[193,36,36],shade:[54,5,10],transmitted:[250,89,47],roughness:.26,scattering:.48},
    height:(x,y,d)=>{
      const z=d/s;
      // Ring at the raised compression lip, then a much lower flat core.
      const rim=.030*Math.exp(-Math.pow((z-.041)/.026,2));
      const press=.013*(shapeNoise(x/s*4.3*scale(controls.detail,.7),y/s*5.2*scale(controls.detail,.7))-.5);
      return s*(.026*round(d,s*.018)+smooth(z/.010)*(rim+press));
    }};
}

/** Broad wax ribbons with alternating folds and a scalloped, twisted
 * perimeter. Their layered relief is an alternating convex/concave field,
 * not a uniform round bevel or a painted pearl gradient. */
function foldedPearl(base:FireRaster,text:string,font:string,s:number,controls:WaxControls):Shape {
  const clean=glyph(base,text,font,s*.035*scale(controls.thickness,.8));
  const phase=(x:number,y:number)=>y/s*16.4*scale(controls.detail,.7)+x/s*3.2+shapeNoise(x/s*2.3,y/s*1.8)*2.4;
  const mask=deformMask(clean,(x,y)=>{
    const p=phase(x,y),u=x/s,v=y/s;
    // Wide draped waves alternately overhang the adjacent fold.
    return [x+s*scale(controls.flow,.85)*(.058*Math.sin(p)+.028*Math.sin(v*6.2+u*3)),y+s*.038*scale(controls.flow,.85)*Math.cos(p*.71)];
  });
  return {mask,depth:s*.025,
    finish:{body:[237,224,231],shade:[119,98,112],transmitted:[255,205,183],roughness:.24,scattering:.55},
    height:(x,y,d)=>{
      const p=phase(x,y),fold=.5+.5*Math.sin(p),thick=round(d,s*.062);
      // Wide shoulders and a narrow recessed overlap along each folded ribbon.
      const crease=Math.exp(-Math.pow((fold-.07)/.12,2));
      return s*thick*(.047+.062*Math.pow(fold,.62)-.014*crease);
    }};
}

/** Render a real scalar relief and derive its normals. The same dielectric
 * optics model lights entirely different geometry. The transparency outside
 * the letters and through the wax comb is kept exactly. */
function shadeShape(shape:Shape,size:number,base:FireRaster,controls:WaxControls):FireRaster {
  const {mask}=shape,finish={...shape.finish},w=mask.width,h=mask.height;
  finish.roughness=clamp(finish.roughness+(controls.roughness-.5)*.8,.04,.99);
  finish.scattering=clamp(finish.scattering*scale(controls.transmission,.95),0,1);
  const p=pixelsOf(mask),d=insideDistance(p,w,h),height=new Float32Array(w*h);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=y*w+x;if(p[i*4+3])height[i]=shape.height(x,y,d[i])*scale(controls.relief,.85)*scale(controls.thickness,.40);
  }
  const face=layer(w,h),im=face.ctx.createImageData(w,h),out=im.data;
  const grad=Math.max(1,Math.round(size*.009));
  for(let y=grad;y<h-grad;y++)for(let x=grad;x<w-grad;x++){
    const i=y*w+x,a=p[i*4+3];if(!a)continue;
    let nx=(height[i-grad]-height[i+grad])/(grad*2),ny=(height[i-grad*w]-height[i+grad*w])/(grad*2);
    const norm=1/Math.hypot(nx,ny,1);nx*=norm;ny*=norm;const nz=norm;
    const main=Math.max(0,-.48*nx-.62*ny+.62*nz),fill=Math.max(0,.77*nx+.13*ny+.62*nz),back=Math.max(0,.55*nx+.68*ny+.49*nz);
    const light=clamp(.22+.74*main+.19*fill);
    const thickness=clamp(height[i]/(size*.075));
    let color=mix(finish.shade,finish.body,light);
    // Bulk transmission approximates colored subsurface transport. Thin rims
    // transmit more; warm light does not turn the material into a metal.
    color=mix(color,finish.transmitted,Math.exp(-thickness*2.2)*finish.scattering*(.24+.76*back));
    const reflect=Math.max(0,-.27*nx-.35*ny+.897*nz);
    const spec=Math.pow(reflect,4+43*(1-finish.roughness));
    const fresnel=.036+.964*Math.pow(1-nz,5);
    color=mix(color,[255,253,243],clamp(spec*(.24*(1-finish.roughness)+.035)+fresnel*.12));
    const grain=(shapeHash(x,y)-.5)*finish.roughness*3*scale(controls.detail,.94);
    const j=i*4;out[j]=clamp(color[0]+grain,0,255);out[j+1]=clamp(color[1]+grain,0,255);out[j+2]=clamp(color[2]+grain,0,255);out[j+3]=a;
  }
  face.ctx.putImageData(im,0,0);
  if(!shape.depth)return {...base,canvas:face.c};
  // Extrusion is created from the real contour. The face stays a distinct
  // material volume, while its sidewall carries the same warm scatter colour.
  const result=layer(w,h),side=layer(w,h);
  const edge=mix(finish.shade,finish.body,.52);
  side.ctx.drawImage(mask,0,0);side.ctx.globalCompositeOperation="source-in";
  side.ctx.fillStyle=`rgb(${edge.map(Math.round).join(",")})`;side.ctx.fillRect(0,0,w,h);
  const depth=Math.min(23,Math.max(1,Math.round(shape.depth*scale(controls.thickness,.75))));
  for(let k=depth;k>0;k--)result.ctx.drawImage(side.c,k*.40,k);
  result.ctx.drawImage(face.c,0,0);
  return {...base,canvas:result.c};
}

/** Every selection starts with the original text/font, not another effect's
 * pre-shaped drips or its pixels. The base raster remains entirely intact.
 * Six separate construction algorithms, each with its own material finish. */
export function renderWaxVariant(base:FireRaster,id:string,slot:VariantSlot,size:number,text:string,font:string,options?:GraphyVariantOptions):FireRaster {
  if(id!=="candleWax")return base;
  const variants=[moldedBlock,moltenRunnels,honeycomb,carvedTapers,pressedSeal,foldedPearl] as const;
  const controls:WaxControls={
    flow:graphyParam(options,"flow"),thickness:graphyParam(options,"thickness"),detail:graphyParam(options,"detail"),
    roughness:graphyParam(options,"roughness"),transmission:graphyParam(options,"transmission"),relief:graphyParam(options,"relief"),
  };
  return shadeShape(variants[slot-1](base,text,font,size,controls),size,base,controls);
}
