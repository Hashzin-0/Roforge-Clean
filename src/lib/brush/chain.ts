type Point = {x:number;y:number;pressure:number};
export type ChainLink = {
  x:number; y:number; angle:number; length:number; width:number; gauge:number;
  arc:number; edge:boolean;
};
export type ChainLayout = {variant:number; links:ChainLink[]; total:number};
const cap=(n:number,a:number,b:number)=>Math.min(b,Math.max(a,n));
const forms=[
  {length:1.88,width:1.02,gauge:.16,pitch:.67}, // forged oval
  {length:2.15,width:.88,gauge:.125,pitch:.73}, // long rectangular paperclip
  {length:1.43,width:1.29,gauge:.19,pitch:.65}, // round curb
  {length:1.91,width:1.38,gauge:.14,pitch:.71}, // marine anchor with crossbar
  {length:1.75,width:1.27,gauge:.165,pitch:.66}, // faceted diamond
] as const;
const MAX_LINKS=2048;
const MAX_SAMPLES=32768;
const EPS=.000001;

export function layoutChain(points:readonly Point[],size:number,variant:number):ChainLayout {
  variant=Number.isFinite(variant)?cap(Math.trunc(variant),0,forms.length-1):0;
  size=Number.isFinite(size)?cap(size,1,2048):1;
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
    const length=size*form.length*lerp;
    const gauge=size*form.gauge*lerp;
    const edge=i%2===1;
    const width=size*form.width*lerp*(edge ? .35 : 1);
    links.push({x:q.x,y:q.y,angle:Math.atan2(dy,dx),length,width,gauge,arc,edge});
  }
  return {variant,links,total};
}

function outline(c:CanvasRenderingContext2D,l:ChainLink,variant:number,centerBar=true){
  const a=l.length/2-l.gauge*.52,b=Math.max(l.gauge*.67,l.width/2-l.gauge*.49);
  c.beginPath();
  if(variant===0||variant===3){
    c.ellipse(0,0,a,b,0,0,Math.PI*2);
  } else if(variant===1) {
    const r=Math.min(a,b)*.62;
    c.moveTo(-a+r,-b);c.lineTo(a-r,-b);c.quadraticCurveTo(a,-b,a,-b+r);
    c.lineTo(a,b-r);c.quadraticCurveTo(a,b,a-r,b);c.lineTo(-a+r,b);
    c.quadraticCurveTo(-a,b,-a,b-r);c.lineTo(-a,-b+r);
    c.quadraticCurveTo(-a,-b,-a+r,-b);
  } else if(variant===2){
    // Curb link: flattened waist with chamfer-like transitions to curved shoulders.
    c.moveTo(-a,0);
    c.bezierCurveTo(-a,-b*.7,-a*.66,-b,-a*.30,-b);
    c.bezierCurveTo(-a*.05,-b,a*.06,-b*.77,a*.29,-b*.79);
    c.bezierCurveTo(a*.75,-b*.91,a,-b*.62,a,0);
    c.bezierCurveTo(a,b*.7,a*.66,b,a*.30,b);
    c.bezierCurveTo(a*.05,b,-a*.06,b*.77,-a*.29,b*.79);
    c.bezierCurveTo(-a*.75,b*.91,-a,b*.62,-a,0);
  } else {
    c.moveTo(-a,0);c.lineTo(-a*.43,-b*.78);c.quadraticCurveTo(0,-b*1.22,a*.43,-b*.78);
    c.lineTo(a,0);c.lineTo(a*.43,b*.78);c.quadraticCurveTo(0,b*1.22,-a*.43,b*.78);c.closePath();
  }
  c.closePath();
  if(variant===3&&centerBar){c.moveTo(0,-b*.85);c.lineTo(0,b*.85);}
}

function paint(c:CanvasRenderingContext2D,l:ChainLink,variant:number,color:string,opacity:number) {
  c.save();
  c.translate(l.x,l.y);c.rotate(l.angle);
  outline(c,l,variant);
  c.lineCap='round';c.lineJoin='round';
  // A body, bevel and narrow specular return read as solid wire even on a dark ground.
  const alpha=c.globalAlpha*opacity;
  c.globalAlpha=alpha*.80;c.strokeStyle='#131821';c.lineWidth=l.gauge*1.22;c.stroke();
  c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=l.gauge*.92;c.stroke();
  c.translate(0,-l.gauge*.19);outline(c,l,variant,false);
  c.strokeStyle='#f8fbff';c.globalAlpha=alpha*(l.edge ? .27 : .48);c.lineWidth=l.gauge*.22;c.stroke();
  c.restore();
}

export function drawChain(ctx:CanvasRenderingContext2D,points:readonly Point[],size:number,variant:number,color:string,opacity:number):void {
  if(!Number.isFinite(opacity)||opacity<=0)return;
  opacity=cap(opacity,0,1);
  const layout=layoutChain(points,size,variant);
  const {links}=layout;
  for(const link of links)paint(ctx,link,layout.variant,color,opacity);
  // At each join, restore a small near-side segment of the previous link where the next
  // link intersects it. The far side stays under the next link: wire, not flat overlapping stamps.
  for(let i=1;i<links.length;i++){
    const a=links[i-1],b=links[i];
    const dx=b.x-a.x,dy=b.y-a.y,separation=Math.hypot(dx,dy);
    if(separation<EPS||separation>(a.length+b.length)*.5)continue;
    const nx=-dy/separation,ny=dx/separation;
    const side=a.edge?-1:1;
    const x=(a.x+b.x)/2+nx*side*Math.min(a.width,b.width)*.43;
    const y=(a.y+b.y)/2+ny*side*Math.min(a.width,b.width)*.43;
    ctx.save();ctx.beginPath();
    ctx.arc(x,y,Math.min(a.gauge,b.gauge)*1.33,0,Math.PI*2);ctx.clip();
    paint(ctx,a,layout.variant,color,opacity);
    ctx.restore();
  }
}
