import { glyphMask, insideDistance, pixelsOf, shapeHash } from "./graphy-shape";
import type { FireRaster } from "./graphy-fire-renderer";

export type BotanicalKind = "vines"|"branches"|"flowers"|"hedge"|"moss"|"roots";
type Point={x:number;y:number};
const point=(i:number,w:number):Point=>({x:i%w,y:Math.floor(i/w)});
const mid=(a:Point,b:Point):Point=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});

/** Zhang–Suen thinning turns the typeface into a branching guide. The glyph
 * itself is never painted: every visible stroke is wood, leaf, moss or petal. */
function skeleton(rgba:Uint8ClampedArray,w:number,h:number) {
  const a=new Uint8Array(w*h);
  for(let i=0;i<a.length;i++)a[i]=rgba[i*4+3]>127?1:0;
  const delta=[-w,-w+1,1,w+1,w,w-1,-1,-w-1];
  for(let iter=0;iter<Math.min(100,Math.ceil(Math.min(w,h)/2));iter++){
    let changed=0;
    for(let pass=0;pass<2;pass++){
      const remove:number[]=[];
      for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
        const i=y*w+x;if(!a[i])continue;
        const p=delta.map(d=>a[i+d]),count=p.reduce((s,v)=>s+v,0);
        if(count<2||count>6)continue;
        let transitions=0;for(let k=0;k<8;k++)if(!p[k]&&p[(k+1)%8])transitions++;
        if(transitions!==1)continue;
        if(pass===0?(p[0]*p[2]*p[4]||p[2]*p[4]*p[6]):(p[0]*p[2]*p[6]||p[0]*p[4]*p[6]))continue;
        remove.push(i);
      }
      for(const i of remove)a[i]=0;
      changed+=remove.length;
    }
    if(!changed)break;
  }
  return a;
}
function pathsOf(a:Uint8Array,w:number,h:number) {
  const neighbours=(i:number)=>{
    const x=i%w,y=Math.floor(i/w),n:number[]=[];
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      if((!dx&&!dy)||x+dx<0||x+dx>=w||y+dy<0||y+dy>=h)continue;
      const j=i+dy*w+dx;if(!a[j])continue;
      if(dx&&dy&&(a[i+dx]||a[i+dy*w]))continue;
      n.push(j);
    }
    return n;
  };
  const links=new Map<number,number[]>();
  for(let i=0;i<a.length;i++)if(a[i])links.set(i,neighbours(i));
  const used=new Set<string>(),key=(i:number,j:number)=>i<j?`${i}:${j}`:`${j}:${i}`;
  const paths:Point[][]=[];
  const trace=(start:number,next:number)=>{
    const result=[point(start,w)];let prev=start,cur=next;
    used.add(key(prev,cur));
    for(let guard=0;guard<a.length;guard++){
      result.push(point(cur,w));
      const options=(links.get(cur)||[]).filter(n=>n!==prev&&!used.has(key(cur,n)));
      if((links.get(cur)?.length||0)!==2||!options.length)break;
      const n=options[0];used.add(key(cur,n));prev=cur;cur=n;
    }
    if(result.length>1)paths.push(result);
  };
  for(const [i,ns] of links)if(ns.length!==2)for(const n of ns)if(!used.has(key(i,n)))trace(i,n);
  for(const [i,ns] of links)for(const n of ns)if(!used.has(key(i,n)))trace(i,n);
  return paths;
}
function strokePath(ctx:CanvasRenderingContext2D,points:Point[]) {
  if(points.length<2)return;
  ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);
  for(let i=1;i<points.length-1;i++){
    const m=mid(points[i],points[i+1]);ctx.quadraticCurveTo(points[i].x,points[i].y,m.x,m.y);
  }
  const end=points[points.length-1];ctx.lineTo(end.x,end.y);ctx.stroke();
}
/** A tapered curved branch with a lit bark ridge. Width decreases toward
 * the tip; forks are attached to its curve, not floating beside the text. */
function branch(ctx:CanvasRenderingContext2D,a:Point,b:Point,c:Point,width:number,root=false) {
  const dx=c.x-a.x,dy=c.y-a.y,mag=Math.hypot(dx,dy)||1,nx=-dy/mag,ny=dx/mag;
  ctx.beginPath();ctx.moveTo(a.x+nx*width,a.y+ny*width);
  ctx.quadraticCurveTo(b.x+nx*width*.62,b.y+ny*width*.62,c.x,c.y);
  ctx.quadraticCurveTo(b.x-nx*width*.62,b.y-ny*width*.62,a.x-nx*width,a.y-ny*width);
  ctx.closePath();ctx.fillStyle=root?"#684528":"#53612c";ctx.fill();
  ctx.beginPath();ctx.moveTo(a.x+nx*width*.3,a.y+ny*width*.3);
  ctx.quadraticCurveTo(b.x+nx*width*.18,b.y+ny*width*.18,c.x,c.y);
  ctx.lineWidth=Math.max(.5,width*.23);ctx.strokeStyle=root?"#ae8956":"#91a34e";ctx.stroke();
}
function leaf(ctx:CanvasRenderingContext2D,x:number,y:number,angle:number,len:number,width:number,tone:number,dry=false) {
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  const grad=ctx.createLinearGradient(0,-width,0,width);
  if(dry){grad.addColorStop(0,"#b1ab70");grad.addColorStop(.46,"#687b35");grad.addColorStop(1,"#344b1d");}
  else {
    grad.addColorStop(0,tone>.5?"#b9e676":"#80c94b");
    grad.addColorStop(.42,tone>.5?"#58a332":"#348b30");
    grad.addColorStop(.52,"#276720");grad.addColorStop(1,"#153e23");
  }
  ctx.fillStyle=grad;ctx.beginPath();ctx.moveTo(0,0);
  ctx.bezierCurveTo(len*.24,-width,len*.68,-width*.82,len,0);
  ctx.bezierCurveTo(len*.72,width*.80,len*.23,width*.70,0,0);ctx.fill();
  ctx.strokeStyle=dry?"rgba(218,209,150,.6)":"rgba(192,227,125,.67)";
  ctx.lineWidth=Math.max(.5,len*.025);ctx.beginPath();ctx.moveTo(0,0);
  ctx.quadraticCurveTo(len*.45,-width*.11,len*.90,0);ctx.stroke();
  ctx.restore();
}
function flower(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,seed:number) {
  ctx.save();ctx.translate(x,y);ctx.rotate(seed*6.28);
  const colors=seed>.68?["#fff0f1","#ee70a2","#aa2862"]:seed>.32?["#f2e6ff","#aa82ef","#6042ad"]:["#fff6cb","#ffc763","#e97735"];
  for(let i=0;i<5;i++){
    ctx.save();ctx.rotate(i*Math.PI*2/5);
    const gr=ctx.createLinearGradient(0,0,0,-r);
    gr.addColorStop(0,colors[2]);gr.addColorStop(.55,colors[1]);gr.addColorStop(1,colors[0]);
    ctx.fillStyle=gr;ctx.beginPath();ctx.ellipse(0,-r*.57,r*.37,r*.58,0,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  ctx.fillStyle="#f4c34a";ctx.beginPath();ctx.arc(0,0,r*.25,0,Math.PI*2);ctx.fill();ctx.restore();
}
export function renderGraphyBotanical(text:string,font:string,kind:BotanicalKind,size=160):FireRaster {
  const g=glyphMask(text,font,size,.38,.34,.40),{width:w,height:h,baseline,left}=g;
  const rgba=pixelsOf(g.canvas),distance=insideDistance(rgba,w,h);
  const lines=pathsOf(skeleton(rgba,w,h),w,h);
  const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Canvas indisponível.");
  ctx.lineCap="round";ctx.lineJoin="round";
  const dense=kind==="hedge"||kind==="moss"||kind==="flowers";
  const root=kind==="roots", woody=kind==="branches"||root;
  // Layered bark strokes follow the medial axes, including the counters.
  for(const points of lines) {
    const m=points[Math.floor(points.length/2)],ix=Math.max(0,Math.min(w-1,Math.round(m.x))),iy=Math.max(0,Math.min(h-1,Math.round(m.y)));
    const radius=Math.max(size*.010,Math.min(size*(woody?.070:dense?.050:.042),distance[iy*w+ix]*(woody?.70:dense?.52:.50)));
    ctx.lineWidth=radius*2.2;ctx.strokeStyle=root?"#392416":"#293919";strokePath(ctx,points);
    ctx.lineWidth=radius*1.45;ctx.strokeStyle=woody?"#705034":"#657338";strokePath(ctx,points);
    ctx.lineWidth=radius*.42;ctx.strokeStyle=woody?"#a58a57":"#a7ad60";strokePath(ctx,points);
  }
  // Twigs grow out from the skeleton rather than being scattered over a
  // letter-shaped fill. Sampling distance controls the thickness of each stroke.
  let n=0;
  for(const points of lines) {
    const stride=Math.max(3,Math.round(size*(dense?.046:.065)));
    for(let j=1;j<points.length;j+=stride,n++){
      const p=points[j],r=shapeHash(n,21),s=shapeHash(n,44);
      const tangent=points[Math.min(points.length-1,j+2)],angle=Math.atan2(tangent.y-p.y,tangent.x-p.x);
      const dir=angle+(n%2?1:-1)*(Math.PI*.32+s*Math.PI*.58);
      const d=distance[Math.round(p.y)*w+Math.round(p.x)]||size*.03;
      const length=Math.min(size*.20,d*.70+size*(.025+r*.08));
      const ex=p.x+Math.cos(dir)*length,ey=p.y+Math.sin(dir)*length;
      const bend=(s-.5)*length*.65,mx=(p.x+ex)/2-Math.sin(dir)*bend,my=(p.y+ey)/2+Math.cos(dir)*bend;
      branch(ctx,p,{x:mx,y:my},{x:ex,y:ey},size*(woody?.017:.010),root);
      if(woody){
        const fork={x:(p.x+2*mx+ex)/4,y:(p.y+2*my+ey)/4};
        const fa=dir+(n%2?-.68:.68),end={x:fork.x+Math.cos(fa)*length*.58,y:fork.y+Math.sin(fa)*length*.58};
        branch(ctx,fork,{x:(fork.x+end.x)/2,y:(fork.y+end.y)/2-size*.016},end,size*.009,root);
      }
      if(!root) {
        const count=woody?2:4;
        for(let k=0;k<count;k++){
          const t=(k+1)/count,xx=(1-t)*(1-t)*p.x+2*(1-t)*t*mx+t*t*ex,yy=(1-t)*(1-t)*p.y+2*(1-t)*t*my+t*t*ey;
          const aa=dir+(k%2?1:-1)*(.52+shapeHash(n,k+70)*.8);
          leaf(ctx,xx,yy,aa,size*(.035+shapeHash(n,k+9)*.037),size*.018,shapeHash(n,k+37),kind==="moss");
        }
      }
    }
  }
  // Dense hedge and moss are built from overlapping clusters. Leaf clusters
  // cross the original guide boundary, giving the living edge a scalloped rim.
  if(dense||kind==="vines") {
    const step=Math.max(2,size*(kind==="moss"?.027:kind==="vines"?.072:.044));
    for(let y=0, row=0;y<h;y+=step,row++)for(let x=0,col=0;x<w;x+=step,col++){
      const xx=x+(shapeHash(col,row)-.5)*step*.72,yy=y+(shapeHash(col+42,row)-.5)*step*.72;
      const ix=Math.round(xx),iy=Math.round(yy);
      if(ix<0||iy<0||ix>=w||iy>=h||rgba[(iy*w+ix)*4+3]<120)continue;
      const seed=shapeHash(col+7,row+8),a=seed*Math.PI*2;
      for(let k=0;k<3;k++){
        const len=size*(kind==="moss"?.021:.032)*(1+shapeHash(col+k*17,row)*.63);
        leaf(ctx,xx,yy,a+k*2.05,len,len*.42,shapeHash(col+31*k,row+6),kind==="moss");
      }
      if(kind==="flowers"&&seed>.92)flower(ctx,xx,yy,size*(.043+shapeHash(col,row+19)*.025),shapeHash(col+3,row+5));
    }
  }
  return {canvas,baseline,left,fontAscent:g.fontAscent,fontDescent:g.fontDescent};
}
