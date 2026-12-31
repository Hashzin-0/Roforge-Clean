import type { FireRaster } from "./graphy-fire-renderer";
import { glyphMask, insideDistance, pixelsOf } from "./graphy-shape";
import { clamp, shapeHash, shapeNoise, type VariantSlot } from "./graphy-variant-kernel";
import { graphyParam, type GraphyVariantOptions } from "./graphy-variant-options";

type Pt=[number,number];
type Crystal={outline:Pt[];faces:Pt[][];seed:number};
const shapeCanvas=(w:number,h:number)=>{
  const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  if(!ctx)throw new Error("Canvas indisponível.");
  return {canvas,ctx};
};
function polygon(ctx:CanvasRenderingContext2D,p:Pt[]){
  ctx.beginPath();ctx.moveTo(...p[0]);for(const q of p.slice(1))ctx.lineTo(...q);
  ctx.closePath();ctx.fill();
}
/** Signed distance, positive in the letter. Inversion includes the counters.
 * Distances are sampled continuously; silhouettes are manufactured before
 * any color is assigned. */
function makeField(g:ReturnType<typeof glyphMask>){
  const src=pixelsOf(g.canvas),{width:w,height:h}=g,inv=src.slice();
  for(let i=3;i<src.length;i+=4)inv[i]=255-src[i];
  const inside=insideDistance(src,w,h),outside=insideDistance(inv,w,h);
  const field=new Float32Array(w*h);
  for(let i=0;i<field.length;i++){
    const a=src[i*4+3];field[i]=a>127?inside[i]-.5:.5-outside[i];
    if(a>0&&a<255)field[i]=a/255-.5;
  }
  const sample=(x:number,y:number)=>{
    if(x<0||y<0||x>=w-1||y>=h-1)return -1000;
    const ix=Math.floor(x),iy=Math.floor(y),k=iy*w+ix,fx=x-ix,fy=y-iy;
    return (field[k]*(1-fx)+field[k+1]*fx)*(1-fy)+(field[k+w]*(1-fx)+field[k+w+1]*fx)*fy;
  };
  return sample;
}
function materialShape(f:(x:number,y:number)=>number,x:number,y:number,u:number,v:number,size:number,slot:VariantSlot,metal:boolean){
  let d=f(x,y);
  if(metal){
    switch(slot){
      // Embossed solid cast: broad rounded strokes, self-supporting edges.
      case 1:return d+size*.037;
      // Folded strip, not the same thick letter with brushing painted onto
      // it. The alternating bends and staggered ends are part of its outline.
      case 2:{
        const wave=Math.sin(v*17),bend=.06*Math.sin(v*9)+.036*wave;
        return f(x+size*(bend+.12*(v-.5)),y+size*.017*Math.sin(u*17)) + size*(.012+.023*wave);
      }
      // Hammer-forged billet: coarse physical peening makes lobes and dents.
      case 3:{
        const n=shapeNoise(u*12,v*12),m=shapeNoise(u*12+17,v*12);
        return f(x+size*.11*(n-.5),y+size*.10*(m-.5))+size*(.027+.062*(n-.5));
      }
      // Pierced relief. Keep both outline rims and recessed ornamental
      // openings, only carving where the stroke itself is wide enough.
      case 4:{
        d+=size*.014;
        const curl=Math.sin((u*8+Math.sin(v*16)*.21)*Math.PI*2);
        const lace=Math.cos((v*5+Math.sin(u*15)*.18)*Math.PI*2);
        if(d>size*.023&&curl*lace>.23)d=Math.min(d,size*(.42-curl*lace)*.046);
        return d;
      }
      // Uneven cast metal, with a sagging lower rim and slag cavities.
      case 5:{
        const rough=shapeNoise(u*17,v*16),coarse=shapeNoise(u*6,v*6);
        const sag=(Math.max(0,v-.35))*Math.pow(shapeNoise(u*14,3),2)*.17;
        d=f(x+size*.10*(coarse-.5),y-size*sag)+size*(.029+.105*(rough-.5));
        if(d>size*.035&&rough>.80&&coarse>.55)d=Math.min(d,size*(.88-rough)*.17);
        return d;
      }
      // The outline itself is diamond-cut by a polygonal tool. Different
      // sides of every glyph receive interrupted straight bevels.
      case 6:{
        const cell=v*8,frac=cell-Math.floor(cell);
        const rise=(.5-Math.abs(frac-.5))*.086;
        const cx=u*8,zig=Math.abs(cx-Math.floor(cx)-.5)*.072;
        return f(x+size*(rise-.020),y+size*(zig-.018))+size*.026;
      }
    }
  }else{
    switch(slot){
      // Step-cut: cut sharp terraces around the engraved silhouette.
      case 1:{
        const a=Math.abs((u*7)%1-.5),b=Math.abs((v*7)%1-.5);
        const bevel=Math.max(a,b)*.053;
        return f(x+size*.07*(v-.5),y)+size*(.044-bevel);
      }
      // Brilliant cut is a faceted thick but angular stone, not a cloud
      // of little gems. Triangular ridges cut actual bends in the perimeter.
      case 2:{
        const a=Math.abs(((v*10+u*2)%1+.5)%1-.5);
        const b=Math.abs(((u*10-v*2)%1+.5)%1-.5);
        return f(x+size*(a-.25)*.10,y+size*(b-.25)*.10)+size*.032;
      }
      // Natural broken mineral. Different brittle materials fracture
      // irregularly; unlike the cuts, the raw outline can grow and chip.
      case 3:{
        const n=shapeNoise(u*9,v*9),m=shapeNoise(u*11+7,v*10);
        return f(x+size*.14*(n-.5),y+size*.13*(m-.5))+size*(.027+.085*(n-.5));
      }
      // Dome-polished specimen: smooth inflated shape with round terminals.
      case 4:return f(x+size*.025*Math.sin(v*10),y)+size*.055;
      // Real open fissure seams on matte rock. Fissure removes a thin
      // portion of geometry instead of just painting a bright crack.
      case 5:{
        const noise=shapeNoise(u*6+shapeNoise(u*3,v*5)*2,v*8);
        d=f(x+size*.035*(shapeNoise(u*14,v*14)-.5),y)+size*.013;
        const crack=Math.abs(noise-.49);
        if(d>size*.009&&shapeNoise(u*4,v*4+2)>.37)
          d=Math.min(d,(crack-.014)*size*.42);
        return d;
      }
      // Squatter rock matrix underneath real crystal protrusions.
      case 6:return f(x+size*.08*(shapeNoise(u*16,v*16)-.5),y)+size*(.006+.060*(shapeNoise(u*11,v*11)-.5));
    }
  }
  return d;
}
function makeCrystal(x:number,y:number,dx:number,dy:number,length:number,width:number,seed:number,id:string):Crystal{
  const sx=-dy,sy=dx;
  const at=(along:number,across:number):Pt=>[x+dx*length*along+sx*width*across,y+dy*length*along+sy*width*across];
  const rootL=at(-.18,-.5),rootR=at(-.18,.5);
  const shoulderL=at(id==="emerald"?.78:.60,-.51),shoulderR=at(id==="emerald"?.78:.60,.51);
  const tipL=at(1,id==="emerald"?-.29:id==="obsidian"?-.19:0);
  const tipR=at(id==="obsidian"?.78:1,id==="emerald"?.29:id==="obsidian"?.32:0);
  const crease=at(.71,.03),root=at(-.11,.03);
  // Amethyst and quartz have prismatic facets. Beryl often has squared
  // terminations; volcanic glass instead has a broad blade-like fracture.
  const outline=[rootL,shoulderL,tipL,tipR,shoulderR,rootR];
  const faces=[ [rootL,shoulderL,tipL,crease,root],
    [root,crease,tipR,shoulderR,rootR], [shoulderL,tipL,tipR,shoulderR,crease] ];
  return {outline,faces,seed};
}
function addCrystals(g:ReturnType<typeof glyphMask>,ctx:CanvasRenderingContext2D,field:(x:number,y:number)=>number,
  size:number,id:string,slot:VariantSlot,detail:number,relief:number):Crystal[]{
  const output:Crystal[]=[],step=size*(slot===3?.15:.085)*(1.25-detail*.50);
  const max=slot===3?180:500;
  let serial=0;
  for(let y=g.baseline-g.ascent-size*.04;y<g.baseline+g.descent+size*.05;y+=step){
    for(let x=g.left-size*.05;x<g.width-size*.24;x+=step){
      if(output.length>=max)return output;
      const seed=serial++,cx=x+(shapeHash(seed,5)-.5)*step*.80,cy=y+(shapeHash(seed,7)-.5)*step*.80;
      const d=field(cx,cy);
      if(d<size*.009||slot===3&&d>size*.045||shapeHash(seed,9)>(slot===3?.67:.86))continue;
      const nx=field(cx-step*.27,cy)-field(cx+step*.27,cy);
      const ny=field(cx,cy-step*.27)-field(cx,cy+step*.27);
      const n=Math.hypot(nx,ny)||1;
      const angle=slot===3?.32:.66,turn=(shapeHash(seed,23)-.5)*angle;
      let dx=nx/n+turn,dy=ny/n-.26;
      const norm=Math.hypot(dx,dy)||1;dx/=norm;dy/=norm;
      const crystalLen=size*(slot===3?.10+.15*shapeHash(seed,13):.035+.072*shapeHash(seed,13))*(.65+relief*.70);
      const crystalWidth=size*(slot===3?.052+.053*shapeHash(seed,17):.032+.027*shapeHash(seed,17));
      const cr=makeCrystal(cx,cy,dx,dy,id==="ice"?crystalLen*1.16:crystalLen,crystalWidth,seed,id);
      ctx.fillStyle="#fff";polygon(ctx,cr.outline);output.push(cr);
    }
  }
  return output;
}
export function mineralGeometry(text:string,font:string,id:string,slot:VariantSlot,size:number,metal:boolean,options?:GraphyVariantOptions){
  const fracture=graphyParam(options,"fracture"),relief=graphyParam(options,"relief"),detail=graphyParam(options,"detail");
  const g=glyphMask(text,font,size,.62,.43,.45),field=makeField(g);
  const {canvas,ctx}=shapeCanvas(g.width,g.height),im=ctx.createImageData(g.width,g.height),pixels=im.data;
  for(let y=1;y<g.height-1;y++)for(let x=1;x<g.width-1;x++){
    const u=(x-g.left)/size,v=(y-(g.baseline-g.ascent))/size;
    let d=materialShape(field,x,y,u,v,size,slot,metal);
    // A strength control affects actual relief/erosion and not opacity alone.
    d+=(relief-.5)*size*.045;
    if(fracture!==.5)d+=(fracture-.5)*size*.055*(shapeNoise(u*19,v*19)-.5);
    if(detail!==.5)d+=(detail-.5)*size*.021*(shapeNoise(u*29,v*29)-.5);
    if(fracture>.5&&d>size*.008){
      const crack=Math.abs(shapeNoise(u*9+shapeNoise(u*4,v*4)*2,v*11)-.49);
      if(shapeNoise(u*3,v*3+7)>.62)d=Math.min(d,(crack-(fracture-.5)*.034)*size*.44);
    }
    const a=clamp(d+.5)*255;if(a<.5)continue;
    const p=(y*g.width+x)*4;pixels[p]=pixels[p+1]=pixels[p+2]=255;pixels[p+3]=a;
  }
  ctx.putImageData(im,0,0);
  const crystals=!metal&&(slot===3||slot===6)?addCrystals(g,ctx,field,size,id,slot,detail,relief):[];
  return {mask:{canvas,baseline:g.baseline,left:g.left,fontAscent:g.fontAscent,fontDescent:g.fontDescent} satisfies FireRaster,crystals};
}
const mineralColor:Record<string,[number,number,number]>={
  ice:[139,218,246],amethyst:[153,76,218],emerald:[23,168,86],obsidian:[42,34,62],
};
export function compositeMineral(face:FireRaster,mask:FireRaster,crystals:Crystal[],metal:boolean,id:string,slot:VariantSlot,size:number,options?:GraphyVariantOptions):FireRaster{
  const {canvas,ctx}=shapeCanvas(face.canvas.width,face.canvas.height);
  const depth=metal?([.075,.025,.054,.035,.061,.084] as const)[slot-1]:
    ([.071,.058,.035,.016,.040,.021] as const)[slot-1];
  const side=shapeCanvas(canvas.width,canvas.height);
  side.ctx.drawImage(mask.canvas,0,0);side.ctx.globalCompositeOperation="source-in";
  const gradient=side.ctx.createLinearGradient(0,face.baseline-size*.70,0,face.baseline+size*.28);
  const metalColor:Record<string,string>={gold:"#79501a",silver:"#4b5564",chrome:"#313c44",copper:"#6d3220",bronze:"#603716"};
  const colors=metalColor[id]??{ice:"#276d9b",amethyst:"#38176a",emerald:"#07482e",obsidian:"#171021"}[id]??"#222";
  gradient.addColorStop(0,colors);gradient.addColorStop(.46,"#27262c");gradient.addColorStop(1,colors);
  side.ctx.fillStyle=gradient;side.ctx.fillRect(0,0,canvas.width,canvas.height);
  const steps=Math.max(1,Math.round(depth*size*(.55+.90*graphyParam(options,"relief"))));
  for(let k=steps;k>=1;k--)ctx.drawImage(side.canvas,k*.62,k*.78);
  ctx.drawImage(face.canvas,0,0);
  if(crystals.length){
    const tint=mineralColor[id]??mineralColor.ice;
    for(const c of crystals){
      // These are shared-vertex polygons with different outward normals,
      // not icons stamped inside a text-shaped clip. Draw their full facets
      // across the crystal silhouette.
      for(let faceIndex=0;faceIndex<c.faces.length;faceIndex++){
        const gain=[.60,.94,1.39][faceIndex]*(.83+.30*shapeHash(c.seed,faceIndex+36));
        const lift=faceIndex===2?44:faceIndex===1?15:0;
        const col=tint.map(n=>Math.round(clamp(n*gain+lift,0,255)));
        const poly=c.faces[faceIndex],x=poly[0][0],y=poly[0][1],end=poly[2];
        const light=ctx.createLinearGradient(x,y,end[0]+.001,end[1]+.001);
        light.addColorStop(0,`rgb(${col.map(n=>Math.round(n*.65)).join(",")})`);
        light.addColorStop(.71,`rgb(${col.join(",")})`);
        light.addColorStop(1,`rgb(${col.map(n=>Math.round(clamp(n+22,0,255))).join(",")})`);
        ctx.fillStyle=light;polygon(ctx,poly);
      }
    }
  }
  return {...face,canvas};
}


