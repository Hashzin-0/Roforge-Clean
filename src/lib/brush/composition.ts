import type { BrushPoint, BrushSettings } from "./engine";

const segmentLength=(a:BrushPoint,b:BrushPoint)=>Math.hypot(b.x-a.x,b.y-a.y);
const nib=(preset:BrushSettings["preset"], variant:number) => preset==="marker"
  ? {angle:-.63+variant*.15,stretch:2.18-variant*.14}
  : preset==="ink" ? {angle:.65-variant*.05,stretch:1.25+variant*.12}
  : {angle:0,stretch:1};

export function paintNibRadius(preset:BrushSettings["preset"],variant:number,nx:number,ny:number){
  const { angle, stretch }=nib(preset,variant);
  const u=nx*Math.cos(angle)+ny*Math.sin(angle),v=-nx*Math.sin(angle)+ny*Math.cos(angle);
  return Math.hypot(u*stretch,v);
}
const circle=(ctx:CanvasRenderingContext2D,x:number,y:number,r:number)=>{
  ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,Math.PI*2);
};
export function drawPaintLine(ctx:CanvasRenderingContext2D, points:readonly BrushPoint[], settings:BrushSettings, variant:number) {
  if(!points.length)return;
  const ratio=settings.preset==="pencil"?.105:settings.preset==="marker"?.55:settings.preset==="ink"?.55:settings.preset==="oil"?.7:.83;
  const width=(p:BrushPoint)=>Math.max(.65,settings.size*ratio*(.84+variant*.1)*(settings.pressure?Math.max(.14,p.pressure):1));
  ctx.save();ctx.globalAlpha=settings.opacity;ctx.fillStyle=settings.color;
  // One compound fill avoids darker seams when the user chooses translucent ink.
  ctx.beginPath();
  points.forEach((p,i)=>{
    const r=width(p)*.5, {angle,stretch}=nib(settings.preset,variant);
    if(stretch===1)circle(ctx,p.x,p.y,r);
    else {
      ctx.moveTo(p.x+Math.cos(angle)*r*stretch,p.y+Math.sin(angle)*r*stretch);
      ctx.ellipse(p.x,p.y,r*stretch,r,angle,0,Math.PI*2);
    }
    const next=points[i+1],dist=next?segmentLength(p,next):0;if(!next||dist<.01)return;
    const nx=(p.y-next.y)/dist,ny=(next.x-p.x)/dist;
    const u=nx*Math.cos(angle)+ny*Math.sin(angle),v=-nx*Math.sin(angle)+ny*Math.cos(angle);
    const radius=paintNibRadius(settings.preset,variant,nx,ny);
    const sx=(u*stretch*stretch*Math.cos(angle)-v*Math.sin(angle))/radius;
    const sy=(u*stretch*stretch*Math.sin(angle)+v*Math.cos(angle))/radius, nr=width(next)*.5;
    ctx.moveTo(p.x+sx*r,p.y+sy*r);ctx.lineTo(p.x-sx*r,p.y-sy*r);
    ctx.lineTo(next.x-sx*nr,next.y-sy*nr);ctx.lineTo(next.x+sx*nr,next.y+sy*nr);ctx.closePath();
  });
  if(settings.preset==="pencil")ctx.globalAlpha*=.63;
  ctx.fill();
  if(settings.preset==="pencil"){
    // Broken graphite grains use travelled distance, independent of event frequency.
    ctx.clip();
    ctx.beginPath();
    let carry=0,grain=0;
    const spacing=Math.max(1.2,settings.size*.052);
    for(let i=1;i<points.length&&grain<1700;i++){
      const from=points[i-1],to=points[i],d=segmentLength(from,to);
      if(d<.01)continue;
      let s=spacing-carry;
      for(;s<=d&&grain<1700;s+=spacing){
        const t=s/d,j=++grain,edge=Math.sin(j*31.416+variant)*width(from)*.55;
        const x=from.x+(to.x-from.x)*t+(from.y-to.y)/d*edge;
        const y=from.y+(to.y-from.y)*t+(to.x-from.x)/d*edge;
        circle(ctx,x,y,spacing*(.13+.23*Math.pow(Math.sin(j*13.95),2)));
      }
      carry=(carry+d)%spacing;
    }
    ctx.globalAlpha=settings.opacity*.81;ctx.fill();
  }
  if(points.length>1&&settings.preset==="oil"){
    ctx.clip();ctx.globalAlpha*=.28;ctx.strokeStyle="#fff2d2";ctx.lineWidth=Math.max(.5,settings.size*.035);
    ctx.lineCap="round";ctx.lineJoin="round";
    for(const offset of [-.19,.05,.2]){
      ctx.beginPath();points.forEach((p,i)=>{
        const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],d=segmentLength(a,b)||1;
        const x=p.x+(a.y-b.y)*width(p)*offset/d,y=p.y+(b.x-a.x)*width(p)*offset/d;
        if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);
      });ctx.stroke();
    }
  }
  ctx.restore();
}

export function brushFillBounds(from:BrushPoint,to:BrushPoint,size:number,width:number,height:number){
  const tap=Math.hypot(from.x-to.x,from.y-to.y)<4;
  const left=Math.max(0,tap?from.x-size/2:Math.min(from.x,to.x));
  const top=Math.max(0,tap?from.y-size/2:Math.min(from.y,to.y));
  const right=Math.min(width,tap?from.x+size/2:Math.max(from.x,to.x));
  const bottom=Math.min(height,tap?from.y+size/2:Math.max(from.y,to.y));
  return {left,top,width:Math.max(1,right-left),height:Math.max(1,bottom-top)};
}
type XY={x:number;y:number};
export function fractureCells(width:number,height:number,pitch:number,variant:number):XY[][]{
  if(![width,height,pitch,variant].every(Number.isFinite)||width<=0||height<=0)return [];
  const unit=Math.max(4,pitch,Math.sqrt(width*height/340),width/42,height/42);
  const columns=Math.ceil(width/unit),rows=Math.ceil(height/unit);
  const jitter=(i:number,j:number,k:number)=>{
    const f=Math.sin(i*127.1+j*311.7+k*70.1+variant*21.3)*43758.5453;
    return f-Math.floor(f);
  };
  const at=(i:number,j:number)=>({x:(i+.16+jitter(i,j,1)*.68)*unit,y:(j+.16+jitter(i,j,2)*.68)*unit});
  const cells:XY[][]=[];
  for(let j=-1;j<=rows;j++)for(let i=-1;i<=columns;i++){
    const p=at(i,j);
    let poly:XY[]=[{x:0,y:0},{x:width,y:0},{x:width,y:height},{x:0,y:height}];
    for(let dy=-2;dy<=2&&poly.length;dy++)for(let dx=-2;dx<=2&&poly.length;dx++) {
      if(!dx&&!dy)continue;
      const q=at(i+dx,j+dy),nx=q.x-p.x,ny=q.y-p.y,limit=(q.x*q.x+q.y*q.y-p.x*p.x-p.y*p.y)/2;
      const distance=(h:XY)=>h.x*nx+h.y*ny-limit;
      const next:XY[]=[];
      for(let k=0;k<poly.length;k++){
        const a=poly[k],b=poly[(k+1)%poly.length],da=distance(a),db=distance(b);
        if(da<=0)next.push(a);
        if((da<=0)!==(db<=0)){
          const t=da/(da-db); next.push({x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y)});
        }
      }
      poly=next;
    }
    if(poly.length>2)cells.push(poly);
  }
  return cells;
}
export function drawPatternFill(ctx:CanvasRenderingContext2D,from:BrushPoint,to:BrushPoint,settings:BrushSettings,variant:number,width:number,height:number){
  const box=brushFillBounds(from,to,settings.size,width,height);
  let step=Math.max(4,settings.size*(.14+variant*.035));
  step=Math.max(step,Math.sqrt(box.width*box.height/2700),box.width/160,box.height/160);
  const rows=Math.ceil(box.height/step),columns=Math.ceil(box.width/step);
  ctx.save();ctx.globalAlpha=settings.opacity;ctx.strokeStyle=settings.color;ctx.fillStyle=settings.color;
  ctx.beginPath();ctx.rect(box.left,box.top,box.width,box.height);ctx.clip();
  ctx.beginPath();ctx.lineWidth=Math.max(.65,step*.085);ctx.lineJoin="round";
  if(settings.preset==="grid"){
    for(let i=0;i<=columns;i++){const x=box.left+(i+.5)*step;ctx.moveTo(x,box.top);ctx.lineTo(x,box.top+box.height);}
    for(let j=0;j<=rows;j++){const y=box.top+(j+.5)*step;ctx.moveTo(box.left,y);ctx.lineTo(box.left+box.width,y);}
    ctx.stroke();
  }else if(settings.preset==="crack"){
    const tiles=fractureCells(box.width,box.height,step,variant);
    ctx.strokeStyle=settings.color;ctx.globalAlpha=settings.opacity*.3;ctx.lineWidth=Math.max(1,step*.19);
    for(const cell of tiles){
      for(let n=0;n<cell.length;n++){
        const p=cell[n],x=box.left+p.x,y=box.top+p.y;
        if(n===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      ctx.closePath();
    }
    ctx.stroke();
    ctx.globalAlpha=settings.opacity;ctx.lineWidth=Math.max(.6,step*.055);
    ctx.stroke();
  }else{
    for(let j=0;j<=rows;j++)for(let i=-1;i<=columns;i++){
      const x=box.left+(i+.5+(settings.preset==="scale"&&(j%2)?.5:0))*step,y=box.top+(j+.5)*step;
      if(settings.preset==="scale"){
        ctx.moveTo(x-step*.5,y);
        ctx.bezierCurveTo(x-step*.42,y+step*.36,x-step*.13,y+step*.55,x,y+step*.62);
        ctx.bezierCurveTo(x+step*.13,y+step*.55,x+step*.42,y+step*.36,x+step*.5,y);
      }
      else {const u=Math.max(.04,Math.min(1,(x-box.left)/box.width));circle(ctx,x,y,step*(settings.preset==="halftone"?.1+u*.34:.23));}
    }
    if(settings.preset==="scale")ctx.stroke();else ctx.fill();
  }
  ctx.restore();
}
export function drawLightningPath(ctx:CanvasRenderingContext2D,points:readonly BrushPoint[],settings:BrushSettings,variant:number){
  if(!points.length)return;
  const target=Math.max(6,settings.size*.37);let offset=target;let ix=0;
  const p=points[0];const main=[{x:p.x,y:p.y}];const forks:{x:number;y:number;nx:number;ny:number}[]=[];
  for(let i=1;i<points.length&&main.length<700;i++){
    const a=points[i-1],b=points[i],d=segmentLength(a,b);if(d<.01)continue;
    const nx=(a.y-b.y)/d,ny=(b.x-a.x)/d;let used=offset;
    for(;used<d&&main.length<700;used+=target){
      const t=used/d,jitter=Math.sin((++ix+variant*5)*2.17)*target*.55;
      const x=a.x+(b.x-a.x)*t+nx*jitter,y=a.y+(b.y-a.y)*t+ny*jitter;
      main.push({x,y});
      if(ix%(4+variant%3)===1)forks.push({x,y,nx:nx*(ix%2?1:-1),ny:ny*(ix%2?1:-1)});
    }
    offset=used-d;
  }
  const end=points[points.length-1];main.push(end);
  ctx.save();ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle=settings.color;ctx.fillStyle=settings.color;
  ctx.beginPath();
  if(points.length===1){
    const r=settings.size*.37;
    const bolt=[[-.15,-1],[-.54,.06],[.04,-.11],[-.17,1],[.68,-.35],[.12,-.19],[.37,-1]];
    bolt.forEach(([x,y],i)=>{if(i)ctx.lineTo(p.x+x*r,p.y+y*r);else ctx.moveTo(p.x+x*r,p.y+y*r);});
    ctx.closePath();ctx.globalAlpha=settings.opacity*.24;ctx.lineWidth=Math.max(1,r*.21);ctx.stroke();
    ctx.globalAlpha=settings.opacity;ctx.fill();ctx.restore();return;
  }
  main.forEach((pt,i)=>i?ctx.lineTo(pt.x,pt.y):ctx.moveTo(pt.x,pt.y));
  ctx.globalAlpha=settings.opacity*.25;ctx.lineWidth=Math.max(2,settings.size*.17);ctx.stroke();
  ctx.globalAlpha=settings.opacity;ctx.lineWidth=Math.max(1,settings.size*.054);ctx.stroke();
  ctx.beginPath();for(const f of forks){ctx.moveTo(f.x,f.y);ctx.lineTo(f.x+(f.nx-f.ny*.5)*target,f.y+(f.ny+f.nx*.5)*target);ctx.lineTo(f.x+(f.nx+f.ny*.03)*target*2.2,f.y+(f.ny-f.nx*.03)*target*2.2);}
  ctx.globalAlpha=settings.opacity*.7;ctx.lineWidth=Math.max(.6,settings.size*.025);ctx.stroke();ctx.restore();
}
