import type { FireRaster } from "./graphy-fire-renderer";
import { clamp, shapeHash, shapeNoise, insideDistance, pixelsOf, deformMask } from "./graphy-shape";
import { smooth, type VariantSlot } from "./graphy-variant-kernel";
import { graphyParam, type GraphyVariantOptions } from "./graphy-variant-options";

type Point = [number, number];
type Stroke = Point[];
type Context = CanvasRenderingContext2D;
type OpticalMask = "holographic" | "prism" | "candy" | "galaxy" | "stellar";

function canvasLike(base:FireRaster) {
  const c=document.createElement("canvas");
  c.width=base.canvas.width;c.height=base.canvas.height;
  const ctx=c.getContext("2d",{willReadFrequently:true});
  if(!ctx)throw new Error("Canvas indisponível.");
  return {c,ctx};
}

function glyph(base:FireRaster,text:string,font:string,stroke=0) {
  const {c,ctx}=canvasLike(base);ctx.font=font;ctx.textBaseline="alphabetic";ctx.fillStyle="#fff";
  ctx.strokeStyle="#fff";ctx.lineJoin="round";ctx.lineCap="round";
  if(stroke>0){ctx.lineWidth=stroke;ctx.strokeText(text,base.left,base.baseline);}
  ctx.fillText(text,base.left,base.baseline);
  return c;
}

function contour(src:HTMLCanvasElement, step:number, top=true):Point[] {
  const w=src.width,h=src.height,p=pixelsOf(src),out:Point[]=[];
  for(let x=2;x<w-2;x+=step){
    if(top){for(let y=2;y<h-2;y++){if(p[(y*w+x)*4+3]>170){out.push([x,y]);break;}}}
    else{for(let y=h-3;y>2;y--){if(p[(y*w+x)*4+3]>170){out.push([x,y]);break;}}}
  }
  return out;
}

/** Glyph-specific medial graph obtained by topology-preserving binary thinning.
 * At large export sizes, thin a reduced mask once then rescale the vector paths. */
function medialPaths(src:HTMLCanvasElement,size:number):Stroke[]{
  const scale=Math.min(1,96/size);
  const c=document.createElement("canvas");c.width=Math.max(1,Math.ceil(src.width*scale));c.height=Math.max(1,Math.ceil(src.height*scale));
  const ctx=c.getContext("2d",{willReadFrequently:true});if(!ctx)return [];
  ctx.drawImage(src,0,0,c.width,c.height);
  const w=c.width,h=c.height,p=ctx.getImageData(0,0,w,h).data,mask=new Uint8Array(w*h);
  let active:number[]=[];
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(p[i*4+3]>140){mask[i]=1;active.push(i);}}
  const dirs=[-w,-w+1,1,w+1,w,w-1,-1,-w-1];
  for(let pass=0;pass<Math.ceil(size*scale*.9);pass++){
    let moved=false;
    for(let phase=0;phase<2;phase++){
      const remove:number[]=[];
      for(const i of active){
        if(!mask[i])continue;
        const n=dirs.map(o=>mask[i+o]);const count=n.reduce((a,b)=>a+b,0);
        if(count<2||count>6)continue;
        let turns=0;for(let k=0;k<8;k++)if(n[k]===0&&n[(k+1)%8]===1)turns++;
        if(turns!==1)continue;
        if(phase===0?(n[0]*n[2]*n[4]!==0||n[2]*n[4]*n[6]!==0):(n[0]*n[2]*n[6]!==0||n[0]*n[4]*n[6]!==0))continue;
        remove.push(i);
      }
      if(remove.length){moved=true;for(const i of remove)mask[i]=0;active=active.filter(i=>mask[i]!==0);}
    }
    if(!moved)break;
  }
  function neigh(i:number){
    return dirs.flatMap((d,k)=>mask[i+d]&&(!(k%2)||(!mask[i+dirs[(k+7)%8]]&&!mask[i+dirs[(k+1)%8]]))?[i+d]:[]);
  }
  const graph=new Map(active.map(i=>[i,neigh(i)] as const));
  const seen=new Set<number>(),paths:Stroke[]=[];
  const key=(a:number,b:number)=>Math.min(a,b)*mask.length+Math.max(a,b);
  const point=(i:number):Point=>[(i%w+.5)/scale,(Math.floor(i/w)+.5)/scale];
  function walk(start:number,next:number){
    const ids=[start];let prev=start,curr=next;
    while(!seen.has(key(prev,curr))){
      seen.add(key(prev,curr));ids.push(curr);
      if(curr===start||graph.get(curr)?.length!==2)break;
      const following=graph.get(curr)?.find(n=>n!==prev);if(following===undefined)break;
      prev=curr;curr=following;
    }
    if(ids.length>1)paths.push(ids.map(point));
  }
  for(const [i,ns] of graph)if(ns.length!==2)for(const next of ns)walk(i,next);
  for(const [i,ns] of graph)for(const next of ns)walk(i,next);
  // Isolated dots matter for dotted i, punctuation, and diacritics.
  for(const [i,ns] of graph)if(!ns.length){const a=point(i);paths.push([a,[a[0]+.1,a[1]]]);}
  return paths;
}

/** Re-sample continuous graph strokes, independent of the source's pixel grid. */
function resample(path:Stroke,step:number):Stroke{
  const out:Stroke=[path[0]];let left=step;
  for(let i=1;i<path.length;i++){
    let [ax,ay]=path[i-1];const [bx,by]=path[i];
    let len=Math.hypot(bx-ax,by-ay);
    while(len>=left&&len>0){
      const q=left/len;ax+=(bx-ax)*q;ay+=(by-ay)*q;out.push([ax,ay]);len=Math.hypot(bx-ax,by-ay);left=step;
    }
    left-=len;
  }
  out.push(path[path.length-1]);return out;
}
function pathStroke(ctx:Context,paths:Stroke[],color:string,width:number,blur=0,dash:number[]=[],curve=false){
  ctx.save();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap="round";ctx.lineJoin="round";ctx.setLineDash(dash);
  if(blur){ctx.shadowColor=color;ctx.shadowBlur=blur;}
  ctx.beginPath();
  for(const p of paths){
    ctx.moveTo(...p[0]);
    for(let i=1;i<p.length;i++){
      if(curve&&i<p.length-1)ctx.quadraticCurveTo(...p[i],(p[i][0]+p[i+1][0])*.5,(p[i][1]+p[i+1][1])*.5);
      else ctx.lineTo(...p[i]);
    }
  }
  ctx.stroke();ctx.restore();
}

function neonOutline(ctx:Context,base:FireRaster,text:string,font:string,size:number,spread:number,glow:number){
  ctx.font=font;ctx.textBaseline="alphabetic";ctx.lineJoin="round";ctx.lineCap="round";
  // Two rails trace the actual outer/inner contour. The small transparent gap
  // between the sleeves is cut out, not painted with a dark background color.
  ctx.strokeStyle="#57e9ff";ctx.shadowColor="#15bdd9";ctx.shadowBlur=size*.065*glow;
  ctx.lineWidth=size*.085*spread;ctx.strokeText(text,base.left,base.baseline);
  ctx.shadowBlur=0;ctx.globalCompositeOperation="destination-out";ctx.strokeStyle="#fff";
  ctx.lineWidth=size*.039*spread;ctx.strokeText(text,base.left,base.baseline);
  ctx.globalCompositeOperation="source-over";ctx.strokeStyle="#c7ffff";ctx.lineWidth=size*.013*spread;
  ctx.strokeText(text,base.left,base.baseline);
}

function coiled(paths:Stroke[],size:number,detail=1):Stroke[]{
  return paths.map((path,j)=>{
    const p=resample(path,size*.018/detail);
    return p.map(([x,y],i)=>{
      const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1;
      const off=Math.sin(i*.72+j*1.2)*size*.035;
      return [x-dy/d*off,y+dx/d*off];
    });
  });
}
function kinkPaths(paths:Stroke[],size:number,spacing:number,seed:number,amplitude:number):Stroke[]{
  return paths.map((p,j)=>resample(p,size*spacing).map(([x,y],i,a)=>{
    if(i===0||i===a.length-1)return [x,y];
    const k=(shapeHash(j+seed,i+31)-.5)*size*amplitude;
    const q=a[i-1],r=a[i+1],dx=r[0]-q[0],dy=r[1]-q[1],m=Math.hypot(dx,dy)||1;
    return [x-dy/m*k,y+dx/m*k];
  }));
}
function branches(paths:Stroke[],size:number,seed:number,length:number,detail=1):Stroke[]{
  const out:Stroke[]=[];
  for(let j=0;j<paths.length;j++){
    const p=resample(paths[j],size*.13/detail);
    for(let i=1;i<p.length-1;i++){
      const r=shapeHash(j+seed,i+72);if(r<.37)continue;
      const [x,y]=p[i],dx=p[i+1][0]-p[i-1][0],dy=p[i+1][1]-p[i-1][1],d=Math.hypot(dx,dy)||1;
      const sign=shapeHash(j+seed,i+20)>.5?1:-1;
      const len=size*length*(.42+r*.58),nx=dy/d*sign,ny=-dx/d*sign;
      const q:Stroke=[[x,y],[x+nx*len*.31+dx/d*len*.17,y+ny*len*.31+dy/d*len*.17],
        [x+nx*len*.59-dx/d*len*.13,y+ny*len*.59-dy/d*len*.13],[x+nx*len,y+ny*len]];
      out.push(q);
      if(r>.78)out.push([q[2],[q[2][0]+nx*len*.24+dx/d*len*.23,q[2][1]+ny*len*.24+dy/d*len*.23]]);
    }
  }
  return out;
}

/** These seven-way families use actual outlines or medial vector paths.
 * Neon is a glass tube/sign, electricity is a branching connected path. */
export function opticalEnergy(base:FireRaster,id:"neon"|"electric",slot:VariantSlot,size:number,text:string,font:string,options?:GraphyVariantOptions):FireRaster {
  const {c,ctx}=canvasLike(base),raw=glyph(base,text,font),paths=medialPaths(raw,size);
  const spread=.65+graphyParam(options,"spread")*.70, glow=.25+graphyParam(options,"glow")*1.50, detail=.55+graphyParam(options,"detail")*.90;
  const paint=(p:Stroke[],color:string,width:number,blur=0,dash:number[]=[],curve=false)=>pathStroke(ctx,p,color,width*spread,blur*glow,dash.map(d=>d/detail),curve);
  if(id==="neon"){
    switch(slot){
      case 1:
        paint(paths,"rgba(11,185,245,.48)",size*.104,size*.062,[],true);
        paint(paths,"#038ca8",size*.089,0,[],true);
        paint(paths,"#5eeeff",size*.063,0,[],true);
        paint(paths,"#efffff",size*.027,0,[],true);break;
      case 2:neonOutline(ctx,base,text,font,size,spread,glow);break;
      case 3:{
        const coil=coiled(paths,size,detail);
        paint(coil,"rgba(55,140,244,.67)",size*.032,size*.037,[],true);
        paint(coil,"#74caff",size*.022,0,[],true);
        paint(coil,"#f3feff",size*.010,0,[],true);break;
      }
      case 4:{
        const flex=paths.map(p=>p.map(([x,y]):Point=>[x+Math.sin(y/size*6+x/size*3)*size*.05,y+Math.sin(x/size*5)*size*.025]));
        paint(flex,"rgba(20,206,201,.48)",size*.20,size*.10,[],true);
        paint(flex,"#0a7078",size*.163,0,[],true);
        paint(flex,"#21deda",size*.125,0,[],true);
        paint(flex,"#a2fff0",size*.088,0,[],true);
        paint(flex,"#f7fff9",size*.029,0,[],true);break;
      }
      case 5:{
        const dash=[size*.11,size*.035];
        paint(paths,"#293d63",size*.023,0,[],true);
        paint(paths,"rgba(80,93,255,.47)",size*.094,size*.055,dash,true);
        paint(paths,"#8b96ff",size*.061,0,dash,true);
        paint(paths,"#eeeaff",size*.024,0,dash,true);break;
      }
      default:
        paint(paths,"rgba(16,156,193,.23)",size*.205,size*.07,[],true);
        paint(paths,"rgba(81,173,208,.40)",size*.158,0,[],true);
        paint(paths,"rgba(12,50,75,.62)",size*.133,0,[],true);
        paint(paths,"#6fd4ff",size*.050,0,[],true);
        paint(paths,"#f7ffff",size*.023,0,[],true);
        // The glass sleeve has two broad reflected highlights, independent of its filament.
        paint(paths.map(p=>p.map(([x,y]):Point=>[x-size*.042,y-size*.026])),"rgba(207,249,255,.56)",size*.017,0,[],true);
    }
  }else{
    switch(slot){
      case 1:{
        const leader=kinkPaths(paths,size,.09/detail,11,.095),branch=branches(leader,size,11,.22*spread,detail);
        paint(leader,"rgba(51,92,255,.54)",size*.068,size*.067);
        paint(branch,"#79bfff",size*.016,size*.026);
        paint(leader,"#a1dcff",size*.038,0);paint(leader,"#fff",size*.014);break;
      }
      case 2:{
        // A charged skin follows every glyph counter and outer contour.
        const outline=canvasLike(base);outline.ctx.font=font;outline.ctx.textBaseline="alphabetic";outline.ctx.strokeStyle="#fff";
        outline.ctx.lineWidth=size*.032;outline.ctx.lineJoin="round";outline.ctx.strokeText(text,base.left,base.baseline);
        const warped=deformMask(outline.c,(x,y)=>[x+(shapeNoise(x/size*23,y/size*24)-.5)*size*.052,y+(shapeNoise(x/size*27+12,y/size*21)-.5)*size*.052]);
        const q=warped.getContext("2d");if(q){q.globalCompositeOperation="source-in";q.fillStyle="#a6e5ff";q.fillRect(0,0,c.width,c.height);}
        ctx.shadowColor="#3469ff";ctx.shadowBlur=size*.055*glow;ctx.drawImage(warped,0,0);ctx.shadowBlur=0;
        paint(kinkPaths(paths,size,.10/detail,32,.065),"rgba(87,112,249,.7)",size*.013,size*.015);break;
      }
      case 3:{
        const arcs=coiled(paths,size,detail);
        const doubled=arcs.map(p=>p.map(([x,y]):Point=>[x+size*.04,y-size*.027]));
        paint(arcs,"rgba(86,137,255,.58)",size*.125,size*.10,[],true);
        paint(arcs,"#72d6ff",size*.047,0,[],true);
        paint(doubled,"#acb3ff",size*.019,size*.028,[],true);
        paint(arcs,"#fff",size*.017,0,[],true);break;
      }
      case 4:{
        const leaders=kinkPaths(paths,size,.16/detail,43,.15),forks=branches(leaders,size,43,.32*spread,detail);
        paint(forks,"rgba(91,102,255,.67)",size*.037,size*.048);
        paint(forks,"#b2c3ff",size*.011);
        paint(leaders,"#6488ff",size*.061,size*.058);
        paint(leaders,"#fff",size*.016);break;
      }
      case 5:{
        const spark=kinkPaths(paths,size,.087/detail,55,.07);
        paint(spark,"#254a93",size*.021,size*.023);
        paint(spark,"#97d9ff",size*.016,0,[size*.077,size*.041]);
        for(let j=0;j<spark.length;j++){
          const p=resample(spark[j],size*.19);
          for(let i=0;i<p.length;i++){const [x,y]=p[i],r=size*(.010+shapeHash(j+55,i+81)*.024);
            ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle="#f3fdff";ctx.shadowColor="#557aff";ctx.shadowBlur=size*.045*glow;ctx.fill();}
        }
        ctx.shadowBlur=0;break;
      }
      default:{
        const center=paths.map(p=>p.map(([x,y]):Point=>[x+Math.sin(y/size*8)*size*.025,y+Math.sin(x/size*4)*size*.02]));
        const loops=branches(center,size,61,.13*spread,detail);
        paint(center,"rgba(52,55,202,.34)",size*.245,size*.13,[],true);
        paint(center,"rgba(37,81,190,.77)",size*.176,size*.066,[],true);
        paint(center,"rgba(102,176,255,.88)",size*.108,0,[],true);
        paint(loops,"#8bc4ff",size*.019,size*.026);
        paint(kinkPaths(center,size,.054/detail,62,.046),"#e7f8ff",size*.032,size*.026);
      }
    }
  }
  // Trim only the canvas's own outer row; the intended physical halo stays.
  ctx.clearRect(0,0,c.width,1);ctx.clearRect(0,c.height-1,c.width,1);ctx.clearRect(0,0,1,c.height);ctx.clearRect(c.width-1,0,1,c.height);
  return {...base,canvas:c};
}

/** Tiles are actual disconnected planar fragments cut out of the glyph.
 * Different grids produce different plate topology, not painted facet lines. */
function tiles(base:FireRaster,raw:HTMLCanvasElement,size:number,mode:"triangles"|"plates"|"crystal",seed:number){
  const {c,ctx}=canvasLike(base),w=c.width,h=c.height;
  const step=size*(mode==="triangles"?.23:mode==="plates"?.31:.19);
  for(let y=0,j=0;y<h;y+=step,j++)for(let x=0,i=0;x<w;x+=step,i++){
    const jitter=shapeHash(i+seed,j+11),gap=Math.max(.4,size*.009),lean=(jitter-.5)*step*.08;
    const corners:Stroke=mode==="plates"?[[x+gap,y+gap],[x+step-gap,y+gap+lean],[x+step-gap,y+step-gap],[x+gap,y+step-gap+lean]]:
      [[x+gap,y+gap],[x+step-gap,y+gap+lean],[x+step-gap,y+step-gap],[x+gap,y+step-gap]];
    const center:Point=[x+step*(.42+.16*jitter),y+step*(.40+.20*shapeHash(i+20,j+seed))];
    const pieces:Stroke[]=mode==="plates"?[corners]:mode==="crystal"?
      corners.map((p,k):Stroke=>[p,corners[(k+1)%4],center]):
      (i+j)%2===0?[[corners[0],corners[1],[corners[2][0]-gap,corners[2][1]-gap]],[corners[0],[corners[2][0]+gap,corners[2][1]+gap],corners[3]]]:
      [[corners[0],corners[1],corners[3]],[corners[1],corners[2],corners[3]]];
    for(let k=0;k<pieces.length;k++){
      const p=pieces[k],move=size*.026*(shapeHash(i+seed*3,j+k*13)-.5),dy=size*.019*(shapeHash(j+seed*9,i+k*7)-.5);
      ctx.save();ctx.translate(move,dy);ctx.beginPath();ctx.moveTo(...p[0]);for(const q of p.slice(1))ctx.lineTo(...q);ctx.closePath();ctx.clip();
      ctx.drawImage(raw,0,0);ctx.restore();
    }
  }
  return c;
}

/** Thin plates/laminations shift actual glyph slices with independently
 * clipped cross-sections. The gaps remain transparent. */
function ribbons(base:FireRaster,raw:HTMLCanvasElement,size:number,mode:"diagonal"|"vertical"|"horizontal",seed:number){
  const {c,ctx}=canvasLike(base),w=c.width,h=c.height;
  const vertical=mode==="vertical",diagonal=mode==="diagonal",step=size*(vertical?.108:diagonal?.165:.14);
  const total=(vertical?w:h)+(diagonal?w*.4:0);
  for(let i=0,pos=diagonal?-w*.4:0;pos<total;pos+=step,i++){
    const gap=size*(vertical?.010:.007);
    const dx=size*(shapeHash(i,seed)-.5)*(diagonal?.13:vertical?.035:.07);
    const dy=size*(shapeHash(i+19,seed)-.5)*(vertical?.054:.04);
    ctx.save();ctx.translate(dx,dy);ctx.beginPath();
    if(vertical)ctx.rect(pos+gap,0,step-gap*2,h);
    else if(diagonal){ctx.moveTo(0,pos+gap);ctx.lineTo(w,pos+w*.4+gap);ctx.lineTo(w,pos+step+w*.4-gap);ctx.lineTo(0,pos+step-gap);ctx.closePath();}
    else ctx.rect(0,pos+gap,w,step-gap*2);
    ctx.clip();ctx.drawImage(raw,0,0);ctx.restore();
  }
  return c;
}

/** A field-based erosion/dissolve changes occupancy. It is used for gas and
 * star clusters, and for jagged sugar crystals; no uniform icon stamping. */
function occupancy(base:FireRaster,raw:HTMLCanvasElement,size:number,mode:"sugar"|"nebula"|"dust"|"cluster"|"convection"|"film"|"band"|"bar",seed:number){
  const {c,ctx}=canvasLike(base),w=c.width,h=c.height,a=pixelsOf(raw),distance=insideDistance(a,w,h);
  const im=ctx.createImageData(w,h),out=im.data;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=y*w+x,alpha=a[i*4+3];if(!alpha)continue;
    const u=(x-base.left)/size,v=(y-base.baseline)/size,depth=distance[i]/size;
    const n=shapeNoise(u*5+seed,v*5),q=shapeNoise(u*16+n*2,v*14-n*2);
    let factor=1;
    switch(mode){
      case "sugar":factor=smooth((depth-(q-.55)*.031)/.017);break;
      case "nebula":factor=(.18+.82*smooth((n*.64+q*.36-.23)/.60))*smooth(depth/.027);break;
      case "bar":{
        const bar=Math.exp(-(((v+.38+Math.sin(u*2.4)*.055)/.115)**2));
        const arms=.5+.5*Math.cos(u*10+v*14+n*3);
        factor=clamp(.24+bar*.69+arms*.22*smooth(n));break;
      }
      case "dust":factor=1-.90*Math.exp(-(((v+.36+Math.sin(u*4+n)*.22)/.075)**2));break;
      case "cluster":{
        const cells=36,ix=Math.floor(u*cells),iy=Math.floor(v*cells),random=shapeHash(ix+seed,iy-22);
        const dx=u*cells-ix-(.18+shapeHash(ix+11,iy)*.64),dy=v*cells-iy-(.18+shapeHash(ix,iy+11)*.64);
        const star=Math.exp(-(dx*dx+dy*dy)/(.009+.075*random**3));
        factor=clamp(.25*n+.39*smooth((n-.36)/.5)+star*.94);break;
      }
      case "convection":factor=.32+.68*smooth((q-.38)/.34);break;
      case "film":factor=.14+.86*Math.exp(-(((depth-.018)/.014)**2));break;
      case "band":factor=.24+.76*smooth((Math.sin(u*7+v*13+n*3)+.2)/1.2);break;
    }
    const k=i*4;out[k]=out[k+1]=out[k+2]=255;out[k+3]=alpha*clamp(factor);
  }
  ctx.putImageData(im,0,0);return c;
}

function molded(base:FireRaster,raw:HTMLCanvasElement,size:number,mode:"pull"|"taffy"|"lens"|"gas"|"giant"|"elliptic"|"spiral"){
  const w=raw.width,h=raw.height;
  return deformMask(raw,(x,y)=>{
    const u=(x-base.left)/size,v=(y-base.baseline)/size;let dx=0,dy=0;
    switch(mode){
      case "pull": dx=Math.sin(v*5+u*3)*.11;dy=Math.sin(u*4)*.08;break;
      case "taffy":dx=Math.sin(v*11+u*2)*.10;dy=Math.cos(u*4+v*2)*.07;break;
      case "lens":dx=Math.sin(v*4)*.06;dy=Math.sin(u*4.3)*.07;break;
      case "gas":dx=(shapeNoise(u*5,v*6)-.5)*.19;dy=(shapeNoise(u*6+19,v*6)-.5)*.15;break;
      case "giant":dx=(shapeNoise(u*5,v*5)-.5)*.11;dy=(shapeNoise(u*7,v*5)-.5)*.17;break;
      case "elliptic":dy=(y-(h*.5))*.13/size;dx=(x-w*.5)*.015/size;break;
      case "spiral":dx=Math.sin(v*9+u*4)*.10;dy=Math.cos(u*8+v*2)*.055;break;
    }
    return [x+dx*size,y+dy*size];
  });
}

function draping(base:FireRaster,raw:HTMLCanvasElement,size:number,mode:"caramel"|"crystals"|"corona"|"loop"|"filament"|"granule",seed:number){
  const {c,ctx}=canvasLike(base);ctx.drawImage(raw,0,0);ctx.fillStyle="#fff";ctx.strokeStyle="#fff";ctx.lineCap="round";
  const bottom=mode==="caramel",pts=contour(raw,Math.max(3,Math.round(size*(mode==="granule"?.05:.15))),!bottom);
  for(let i=0;i<pts.length;i++){
    const [x,y]=pts[i],r=shapeHash(i+seed,30),q=shapeHash(i+seed,70);
    if(mode==="caramel"){
      if(r<.39)continue;const rad=size*(.035+r*.045),len=Math.min(c.height-y-2,size*(.085+q*.21)),lean=(q-.5)*size*.08;
      ctx.beginPath();ctx.moveTo(x-rad,y-size*.025);
      ctx.bezierCurveTo(x-rad*.80,y+len*.37,x+lean-rad*.75,y+len*.83,x+lean-rad*.47,y+len);
      ctx.quadraticCurveTo(x+lean+rad*.70,y+len*1.19,x+lean+rad*.64,y+len*.75);
      ctx.bezierCurveTo(x+lean+rad*.57,y+len*.45,x+rad*.7,y+len*.14,x+rad,y-size*.025);ctx.closePath();ctx.fill();
    }else if(mode==="crystals"){
      if(r<.25)continue;const rad=size*(.022+r*.032),len=Math.min(y-2,size*(.04+q*.17)),lean=(q-.5)*size*.09;
      ctx.beginPath();ctx.moveTo(x-rad,y+rad);ctx.lineTo(x-rad*.68,y-len*.37);ctx.lineTo(x+lean,y-len);ctx.lineTo(x+rad,y-len*.22);ctx.lineTo(x+rad,y+rad);ctx.closePath();ctx.fill();
    }else if(mode==="granule"){
      const rad=size*(.014+r*.026);
      ctx.beginPath();ctx.ellipse(x,y,rad*(1.1+q),rad,0,0,Math.PI*2);ctx.fill();
    }else if(mode==="corona"){
      if(r<.46)continue;const rad=size*(.012+r*.022),len=Math.min(y-2,size*(.05+q*.22));
      ctx.beginPath();ctx.moveTo(x-rad,y+rad);ctx.quadraticCurveTo(x-rad*1.2,y-len*.65,x+(q-.5)*size*.12,y-len);
      ctx.quadraticCurveTo(x+rad*.29,y-len*.34,x+rad,y+rad);ctx.closePath();ctx.fill();
    }else if(mode==="loop"){
      if(r<.38||i+1>=pts.length||pts[i+1][0]-x>size*.25)continue;
      const [ex,ey]=pts[i+1];ctx.lineWidth=size*(.014+q*.024);ctx.beginPath();ctx.moveTo(x,y+2);
      ctx.bezierCurveTo(x-size*.02,y-size*(.10+q*.30),ex+size*.045,ey-size*(.10+q*.30),ex,ey+2);ctx.stroke();
    }else{
      if(r<.23)continue;ctx.lineWidth=size*(.009+q*.012);ctx.beginPath();ctx.moveTo(x,y+2);
      ctx.bezierCurveTo(x+size*.08,y-size*.05,x-size*.13,y-size*.17,x+(q-.5)*size*.28,y-size*.23);ctx.stroke();
    }
  }
  return c;
}

/** Pulled taffy is made of interweaving strands along the actual medial
 * graph. A shared inflated interior fuses the stretched strands into one
 * continuous candy, while their outer lobes remain visible. */
function braidedCandy(base:FireRaster,raw:HTMLCanvasElement,size:number,spread:number){
  const {c,ctx}=canvasLike(base),paths=medialPaths(raw,size);
  const pathGroups:Stroke[][]=[[],[],[]];
  for(let j=0;j<paths.length;j++){
    const points=resample(paths[j],size*.023);
    for(let strand=0;strand<3;strand++){
      pathGroups[strand].push(points.map(([x,y],i):Point=>{
        const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1;
        const off=Math.sin(i*.31+strand*Math.PI*2/3+j*.23)*size*.044*spread;
        return [x-dy/d*off,y+dx/d*off];
      }));
    }
  }
  pathStroke(ctx,paths,"#fff",size*.074*spread,0,[],true);
  for(const group of pathGroups)pathStroke(ctx,group,"#fff",size*.057*spread,0,[],true);
  return molded(base,c,size,"taffy");
}

/** Six separate shape constructors in each material family. */
export function opticalGeometry(base:FireRaster,id:OpticalMask,slot:VariantSlot,size:number,text:string,font:string,options?:GraphyVariantOptions):FireRaster {
  const spread=.65+graphyParam(options,"spread")*.70, detail=1.45-graphyParam(options,"detail")*.90;
  const raw=glyph(base,text,font,Math.max(0,size*(spread-1)*.12)),thick=()=>glyph(base,text,font,size*.044*spread);
  const tileSize=size*detail;
  let canvas:HTMLCanvasElement;
  switch(id){
    case "holographic":
      switch(slot){
        case 1:canvas=tiles(base,raw,tileSize,"triangles",11);break;
        case 2:canvas=ribbons(base,raw,tileSize,"diagonal",22);break;
        case 3:canvas=molded(base,thick(),size,"pull");break;
        case 4:canvas=tiles(base,thick(),tileSize,"plates",44);break;
        case 5:canvas=ribbons(base,raw,tileSize,"vertical",55);break;
        default:canvas=occupancy(base,molded(base,thick(),size,"lens"),size,"film",66);
      }break;
    case "prism":
      switch(slot){
        case 1:canvas=tiles(base,thick(),tileSize,"triangles",17);break;
        case 2:canvas=tiles(base,raw,tileSize,"crystal",28);break;
        case 3:canvas=ribbons(base,thick(),tileSize,"diagonal",39);break;
        case 4:canvas=molded(base,glyph(base,text,font,size*.09*spread),size,"lens");break;
        case 5:canvas=ribbons(base,raw,tileSize,"vertical",51);break;
        default:canvas=draping(base,thick(),size*spread,"crystals",62);
      }break;
    case "candy":
      switch(slot){
        case 1:canvas=molded(base,raw,size,"pull");break;
        case 2:canvas=occupancy(base,draping(base,glyph(base,text,font,size*.06*spread),size,"granule",26),size,"sugar",22);break;
        case 3:canvas=molded(base,glyph(base,text,font,size*.11*spread),size,"lens");break;
        case 4:canvas=molded(base,thick(),size,"spiral");break;
        case 5:canvas=braidedCandy(base,raw,size,spread);break;
        default:canvas=draping(base,glyph(base,text,font,size*.04*spread),size,"caramel",67);
      }break;
    case "galaxy":
      switch(slot){
        case 1:canvas=occupancy(base,molded(base,thick(),size,"spiral"),size,"band",11);break;
        case 2:canvas=occupancy(base,molded(base,raw,size,"elliptic"),size,"bar",21);break;
        case 3:canvas=occupancy(base,thick(),size,"dust",33);break;
        case 4:canvas=occupancy(base,molded(base,glyph(base,text,font,size*.09*spread),size,"gas"),size,"nebula",44);break;
        case 5:canvas=molded(base,glyph(base,text,font,size*.045*spread),size,"elliptic");break;
        default:canvas=occupancy(base,glyph(base,text,font,size*.09*spread),size,"cluster",63);
      }break;
    case "stellar":
      switch(slot){
        case 1:canvas=draping(base,thick(),size*spread,"granule",13);break;
        case 2:canvas=molded(base,glyph(base,text,font,size*.11*spread),size,"giant");break;
        case 3:canvas=draping(base,raw,size*spread,"corona",34);break;
        case 4:canvas=draping(base,thick(),size*spread,"loop",43);break;
        case 5:canvas=draping(base,raw,size*spread,"filament",52);break;
        default:canvas=occupancy(base,molded(base,glyph(base,text,font,size*.07*spread),size,"gas"),size,"convection",61);
      }break;
  }
  return {...base,canvas};
}
