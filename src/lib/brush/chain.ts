type Point = {x:number;y:number;pressure:number};
export type ChainLink = {
  x:number; y:number; angle:number; length:number; width:number; gauge:number;
  arc:number; edge:boolean; radial:number; tilt:number;
};
export type ChainLayout = {variant:number; links:ChainLink[]; total:number};
const cap=(n:number,a:number,b:number)=>Math.min(b,Math.max(a,n));
const forms=[
  {length:1.88,width:1.02,gauge:.16,pitch:.60}, // forged oval
  {length:2.15,width:.88,gauge:.125,pitch:.64}, // long rectangular paperclip
  {length:1.43,width:1.29,gauge:.19,pitch:.61}, // round curb
  {length:1.91,width:1.38,gauge:.14,pitch:.63}, // marine anchor with crossbar
  {length:1.75,width:1.27,gauge:.165,pitch:.60}, // faceted diamond
] as const;
const MAX_LINKS=2048;
const MAX_SAMPLES=32768;
const EPS=.000001;

export function layoutChain(points:readonly Point[],size:number,variant:number):ChainLayout {
  variant=Number.isFinite(variant)?cap(Math.trunc(variant),0,forms.length-1):0;
  size=Number.isFinite(size)?cap(size,1,2048):1;
  size *= .72;
  const form=forms[variant], path:Point[]=[], arcs:number[]=[];
  let total=0;
  // Coalesce identical points; derive arc length from the actual captured polyline.
  const increment=Math.max(1,Math.ceil(points.length/MAX_SAMPLES));
  for(let i=0;i<points.length;i+=increment){
    append(points[i]);
  }
  if(points.length>1 && (points.length-1)%increment)append(points[points.length-1]);
  function append(q:Point) {
    if(!Number.isFinite(q.x)||!Number.isFinite(q.y))return;
    const prev=path.at(-1);
    const d=prev?Math.hypot(q.x-prev.x,q.y-prev.y):0;
    if(!Number.isFinite(d))return;
    const pressure=Number.isFinite(q.pressure)?cap(q.pressure,0,1):.5;
    if(prev&&d<EPS){prev.pressure=pressure;return;}
    total+=d;path.push({x:q.x,y:q.y,pressure});arcs.push(total);
  }
  if(!path.length)return {variant,links:[],total};
  let cursor=1;
  function sample(arc:number):Point {
    arc=cap(arc,0,total);
    while(cursor<path.length-1 && arcs[cursor]<arc)cursor++;
    while(cursor>1 && arcs[cursor-1]>arc)cursor--;
    const a=path[cursor-1], b=path[cursor];
    if(!b)return path[0];
    const t=(arc-arcs[cursor-1])/(arcs[cursor]-arcs[cursor-1]);
    return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,pressure:a.pressure+(b.pressure-a.pressure)*t};
  }
  const pitch=size*form.length*form.pitch;
  const count=cap(Math.floor(total/pitch)+1,1,MAX_LINKS);
  const stride=Math.max(pitch,total/MAX_LINKS);
  // Existing links do not slide when a new sample extends a live stroke.
  const start=0;
  const links:ChainLink[]=[];
  for(let i=0;i<count;i++){
    const arc=start+i*stride,q=sample(arc),a=sample(arc-pitch*.56),b=sample(arc+pitch*.56);
    let dx=b.x-a.x,dy=b.y-a.y;
    // A symmetric sample can vanish at a true reversal; prefer the outgoing segment.
    if(Math.hypot(dx,dy)<EPS){dx=b.x-q.x;dy=b.y-q.y;}
    if(Math.hypot(dx,dy)<EPS){dx=q.x-a.x;dy=q.y-a.y;}
    const lerp=.84+.26*q.pressure;
    const length=size*form.length;
    const gauge=size*form.gauge*lerp;
    const edge=i%2===1;
    // Alternate physically orthogonal planes, with the camera tilted 19° from the face.
    const tilt=edge?-71*Math.PI/180:19*Math.PI/180;
    const radial=size*form.width*.5-gauge*.49;
    const width=(radial*2+gauge)*Math.cos(tilt);
    links.push({x:q.x,y:q.y,angle:Math.atan2(dy,dx),length,width,gauge,arc,edge,radial,tilt});
  }
  return {variant,links,total};
}

type Vertex={x:number;y:number;z:number};
const segments=40;
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export function linkWire(link:ChainLink,variant:number):Vertex[] {
  const a=link.length/2-link.gauge*.53,b=link.radial;
  const tx=Math.cos(link.angle),ty=Math.sin(link.angle);
  const planeY=Math.cos(link.tilt),planeZ=Math.sin(link.tilt);
  const superellipse=variant===1?.53:variant===4?1.63:1;
  return Array.from({length:segments+1},(_,i)=>{
    const angle=i*(Math.PI*2/segments);
    const clean=(v:number)=>Math.abs(v)<EPS?0:v;
    const c=clean(Math.cos(angle)),s=clean(Math.sin(angle));
    const along=Math.sign(c)*Math.pow(Math.abs(c),superellipse)*a;
    const cross=Math.sign(s)*Math.pow(Math.abs(s),superellipse)*b*(variant===2?(1-.14*Math.cos(angle*2+.56)):1);
    return {x:link.x+along*tx-cross*ty*planeY,y:link.y+along*ty+cross*tx*planeY,z:cross*planeZ};
  });
}

export type ChainCrossing={x:number;y:number;front:0|1;at:number;gap:number};
export function linkCrossings(a:readonly Vertex[],b:readonly Vertex[]):ChainCrossing[]{
  const hits:ChainCrossing[]=[];
  for(let i=0;i<a.length-1;i++){
    const p=a[i],q=a[i+1],dx=q.x-p.x,dy=q.y-p.y;
    for(let j=0;j<b.length-1;j++){
      const r=b[j],s=b[j+1],ex=s.x-r.x,ey=s.y-r.y;
      if(Math.max(p.x,q.x)<Math.min(r.x,s.x)||Math.max(r.x,s.x)<Math.min(p.x,q.x)||
         Math.max(p.y,q.y)<Math.min(r.y,s.y)||Math.max(r.y,s.y)<Math.min(p.y,q.y))continue;
      const determinant=dx*ey-dy*ex;if(Math.abs(determinant)<EPS)continue;
      const fx=r.x-p.x,fy=r.y-p.y, t=(fx*ey-fy*ex)/determinant,u=(fx*dy-fy*dx)/determinant;
      if(t<0||t>=1||u<0||u>=1)continue;
      const x=p.x+t*dx,y=p.y+t*dy,zA=mix(p.z,q.z,t),zB=mix(r.z,s.z,u);
      const front=zA>zB?0:1;
      if(!hits.some(h=>Math.hypot(x-h.x,y-h.y)<EPS))
        hits.push({x,y,front,at:front===0?i+t:j+u,gap:Math.abs(zA-zB)});
    }
  }
  return hits;
}
function wirePath(ctx:CanvasRenderingContext2D, wire:readonly Vertex[], offsetX=0, offsetY=0) {
  ctx.beginPath();
  wire.forEach((p,i)=>i ? ctx.lineTo(p.x+offsetX,p.y+offsetY) : ctx.moveTo(p.x+offsetX,p.y+offsetY));
}
function paint(ctx:CanvasRenderingContext2D,wire:readonly Vertex[],gauge:number,color:string){
  ctx.save();
  ctx.lineJoin='round'; ctx.lineCap='round';
  // Wall thickness, reflected base metal, and two narrow specular returns.
  wirePath(ctx,wire);
  ctx.strokeStyle='#211e24';ctx.lineWidth=gauge*1.17;ctx.stroke();
  ctx.strokeStyle=color;ctx.lineWidth=gauge*.94;ctx.stroke();
  const alpha=ctx.globalAlpha;
  ctx.globalAlpha=alpha*.25;
  wirePath(ctx,wire,.06*gauge,.19*gauge);ctx.strokeStyle='#30252b';ctx.lineWidth=gauge*.35;ctx.stroke();
  ctx.globalAlpha=alpha*.75;
  wirePath(ctx,wire,-.10*gauge,-.20*gauge);ctx.strokeStyle='#fff0d2';ctx.lineWidth=gauge*.19;ctx.stroke();
  ctx.globalAlpha=alpha*.48;
  wirePath(ctx,wire,-.13*gauge,-.32*gauge);ctx.strokeStyle='#edf4ff';ctx.lineWidth=gauge*.065;ctx.stroke();
  ctx.restore();
}
function nearArc(wire:readonly Vertex[],at:number,length:number){
  const last=wire.length-1,start=Math.floor(at);
  const point=(i:number)=>wire[((i%last)+last)%last];
  const a=point(start),b=point(start+1),t=at-start;
  const middle={x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),z:mix(a.z,b.z,t)};
  function walk(dir:-1|1){
    const out:Vertex[]=[];let prev=middle,remain=length;
    for(let i=0;i<last&&remain>0;i++){
      const next=point(dir===1?start+1+i:start-i);
      const step=Math.hypot(next.x-prev.x,next.y-prev.y);
      if(step>remain){
        const stepT=remain/step;
        out.push({x:mix(prev.x,next.x,stepT),y:mix(prev.y,next.y,stepT),z:mix(prev.z,next.z,stepT)});
        break;
      }
      remain-=step;out.push(next);prev=next;
    }
    return out;
  }
  return [...walk(-1).reverse(),middle,...walk(1)];
}

export function drawChain(ctx:CanvasRenderingContext2D,points:readonly Point[],size:number,variant:number,color:string,opacity:number):void {
  if(!Number.isFinite(opacity)||opacity<=0)return;
  const layout=layoutChain(points,size,variant);
  const {links}=layout;
  const wire=links.map(l=>linkWire(l,layout.variant));
  ctx.save();ctx.globalAlpha*=cap(opacity,0,1);
  for(let i=0;i<links.length;i++){
    const l=links[i];
    paint(ctx,wire[i],l.gauge,color);
    if(layout.variant===3){
      const t=l.radial*.9, nx=-Math.sin(l.angle),ny=Math.cos(l.angle),proj=Math.cos(l.tilt);
      paint(ctx,[{x:l.x-nx*t*proj,y:l.y-ny*t*proj,z:-t*Math.sin(l.tilt)},{x:l.x+nx*t*proj,y:l.y+ny*t*proj,z:t*Math.sin(l.tilt)}],l.gauge*.89,color);
    }
  }
  // Find actual intersections of the projected wires. The sign of the
  // depth difference swaps at the two crossings of an interlocked pair.
  for(let i=1;i<links.length;i++){
    const a=links[i-1],b=links[i];
    if(Math.hypot(b.x-a.x,b.y-a.y)>(a.length+b.length)*.53)continue;
    for(const hit of linkCrossings(wire[i-1],wire[i])){
      const index=i-1+hit.front, g=links[index].gauge;
      const fragment=nearArc(wire[index],hit.at,g*1.24);
      ctx.save();ctx.beginPath();ctx.arc(hit.x,hit.y,g*1.42,0,Math.PI*2);ctx.clip();
      paint(ctx,fragment,g,color);ctx.restore();
    }
  }
  ctx.restore();
}
