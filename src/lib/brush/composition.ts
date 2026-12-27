import type { BrushPoint, BrushSettings } from "./engine";

const segmentLength=(a:BrushPoint,b:BrushPoint)=>Math.hypot(b.x-a.x,b.y-a.y);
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
    const r=width(p)*.5;circle(ctx,p.x,p.y,r);
    const next=points[i+1],dist=next?segmentLength(p,next):0;if(!next||dist<.01)return;
    const nx=(p.y-next.y)/dist,ny=(next.x-p.x)/dist,nr=width(next)*.5;
    ctx.moveTo(p.x+nx*r,p.y+ny*r);ctx.lineTo(p.x-nx*r,p.y-ny*r);
    ctx.lineTo(next.x-nx*nr,next.y-ny*nr);ctx.lineTo(next.x+nx*nr,next.y+ny*nr);ctx.closePath();
  });
  ctx.fill();
  if(points.length>1&&settings.preset==="oil"){
    ctx.globalAlpha*=.25;ctx.strokeStyle="white";ctx.lineWidth=Math.max(.5,settings.size*.035);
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
    const row=(i:number,j:number)=>box.top+(j+.48+.24*Math.sin(i*2.1+j*3.7))*step;
    for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
      const x=box.left+i*step,y=row(i,j);
      ctx.moveTo(x,y);ctx.lineTo(x+step,row(i+1,j));
      if((i+j)%2===0){ctx.moveTo(x,y);ctx.lineTo(x+.43*step,row(i,j+1));}
    }
    ctx.stroke();
  }else{
    for(let j=0;j<=rows;j++)for(let i=-1;i<=columns;i++){
      const x=box.left+(i+.5+(settings.preset==="scale"&&(j%2)?.5:0))*step,y=box.top+(j+.5)*step;
      if(settings.preset==="scale"){ctx.moveTo(x-step*.5,y);ctx.quadraticCurveTo(x,y+step*.9,x+step*.5,y);}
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
  if(points.length===1){circle(ctx,p.x,p.y,Math.max(1,settings.size*.08));ctx.globalAlpha=settings.opacity;ctx.fill();ctx.restore();return;}
  main.forEach((pt,i)=>i?ctx.lineTo(pt.x,pt.y):ctx.moveTo(pt.x,pt.y));
  ctx.globalAlpha=settings.opacity*.25;ctx.lineWidth=Math.max(2,settings.size*.17);ctx.stroke();
  ctx.globalAlpha=settings.opacity;ctx.lineWidth=Math.max(1,settings.size*.054);ctx.stroke();
  ctx.beginPath();for(const f of forks){ctx.moveTo(f.x,f.y);ctx.lineTo(f.x+(f.nx-f.ny*.5)*target,f.y+(f.ny+f.nx*.5)*target);ctx.lineTo(f.x+(f.nx+f.ny*.03)*target*2.2,f.y+(f.ny-f.nx*.03)*target*2.2);}
  ctx.globalAlpha=settings.opacity*.7;ctx.lineWidth=Math.max(.6,settings.size*.025);ctx.stroke();ctx.restore();
}
