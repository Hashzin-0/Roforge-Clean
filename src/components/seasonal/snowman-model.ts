export type SnowAnchor={key:string;u:number};
export type SurfacePoint={x:number;y:number;anchor:SnowAnchor;label:string;jump?:boolean};
export type SnowSurfaceAPI={
  hit:(x:number,y:number,tolerance?:number)=>SurfacePoint|null;
  resolve:(anchor:SnowAnchor)=>SurfacePoint|null;
  step:(anchor:SnowAnchor,direction:number)=>SurfacePoint|null;
  targets:()=>SurfacePoint[];
  exists:(anchor:SnowAnchor)=>boolean;
  next:(anchor:SnowAnchor,target:SurfacePoint,radius:number,occupied?:readonly OccupiedSurface[])=>SurfacePoint|null;
};
export type PartKind="leftBranch"|"rightBranch"|"leftEye"|"rightEye"|"nose"|"hat"|"scarf";
export type SnowPart={kind:PartKind;ball:number|null;x:number;y:number;angle:number;grip:number};
export type SnowmanModel={id:string;anchor:SnowAnchor;radii:number[];parts:SnowPart[]};
export type SnowCircle={x:number;y:number;r:number};
export const partNames:Record<PartKind,string>={
  leftBranch:"Galho esquerdo",rightBranch:"Galho direito",leftEye:"Olho esquerdo",rightEye:"Olho direito",
  nose:"Nariz de cenoura",hat:"Chapéu",scarf:"Cachecol",
};
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const twoParts:readonly PartKind[]=["leftBranch","rightBranch","leftEye","rightEye","nose"];
const threeParts:readonly PartKind[]=["hat","scarf"];
export function ballRadius(mass:number){return clamp(11+Math.cbrt(Math.max(0,mass))*2.15,14,23);}
export function circles(radii:readonly number[]):SnowCircle[]{
  let y=0;return radii.map((r,i)=>{y=i===0?-r:y-(r+radii[i-1])*.93;return {x:0,y,r};});
}
export function makeSnowman(id:string,anchor:SnowAnchor,mass:number):SnowmanModel{
  return {id,anchor,radii:[ballRadius(mass)],parts:[]};
}
const newPart=(kind:PartKind):SnowPart=>({kind,ball:null,x:0,y:0,angle:0,grip:0});
/** Every successive sphere is geometrically smaller, independent of
 * collected mass. Unlock loose accessories exactly once at 2 / 3 balls. */
export function appendSnowball(model:SnowmanModel,mass:number):SnowmanModel{
  if(model.radii.length>=3||mass<=0)return model;
  const radii=[...model.radii,Math.min(ballRadius(mass),model.radii[model.radii.length-1]*.78)];
  const unlock=radii.length===2?twoParts:threeParts;
  return {...model,radii,parts:[...model.parts,...unlock.filter(kind=>!model.parts.some(p=>p.kind===kind)).map(newPart)]};
}
export function hitSnowman(model:SnowmanModel,x:number,y:number,padding=8):boolean{
  return circles(model.radii).some(c=>Math.hypot(x-c.x,y-c.y)<=c.r+padding);
}
export function partIsBranch(kind:PartKind){return kind==="leftBranch"||kind==="rightBranch";}
export function defaultPartPoint(model:SnowmanModel,kind:PartKind):{ball:number;x:number;y:number;angle:number}{
  const top=model.radii.length-1,mid=Math.max(0,top-1);
  switch(kind){
    case "leftBranch":return {ball:mid,x:-1,y:0,angle:Math.PI};
    case "rightBranch":return {ball:mid,x:1,y:0,angle:0};
    case "leftEye":return {ball:top,x:-.27,y:-.31,angle:0};
    case "rightEye":return {ball:top,x:.27,y:-.31,angle:0};
    case "nose":return {ball:top,x:0,y:.02,angle:0};
    case "hat":return {ball:top,x:0,y:-.88,angle:0};
    case "scarf":return {ball:top,x:0,y:.72,angle:0};
  }
}
/** Draggable accessories can attach to any of the actual rendered snow
 * circles. Branch roots contact the rim; other objects sit on the front
 * surface, clamped to the chosen sphere rather than predetermined slots. */
export function snapSnowPart(model:SnowmanModel,kind:PartKind,x:number,y:number):SnowPart|null{
  const all=circles(model.radii);
  let found=-1,distance=Infinity;
  for(let i=0;i<all.length;i++){
    const c=all[i],d=Math.hypot(x-c.x,y-c.y)/c.r;
    if(d<=1+8/c.r&&d<distance){distance=d;found=i;}
  }
  if(found<0)return null;
  const c=all[found],dx=(x-c.x)/c.r,dy=(y-c.y)/c.r,mag=Math.hypot(dx,dy);
  const branch=partIsBranch(kind),limit=branch?1:.91;
  const angle=mag>.001?Math.atan2(dy,dx):kind==="leftBranch"?Math.PI:0;
  const factor=branch?1/Math.max(.001,mag):Math.min(1,limit/Math.max(.001,mag));
  return {kind,ball:found,x:branch?(mag>.001?dx*factor:Math.cos(angle)):dx*factor,
    y:branch?(mag>.001?dy*factor:Math.sin(angle)):dy*factor,angle:branch?angle:0,grip:model.parts.find(p=>p.kind===kind)?.grip??0};
}
export function attachDefault(model:SnowmanModel,kind:PartKind):SnowmanModel{
  const at=defaultPartPoint(model,kind);
  return {...model,parts:model.parts.map(p=>p.kind===kind?{...p,...at}:p)};
}
export function movePartByKey(model:SnowmanModel,kind:PartKind,dx:number,dy:number):SnowmanModel{
  const p=model.parts.find(p=>p.kind===kind);if(!p||p.ball===null)return attachDefault(model,kind);
  const c=circles(model.radii)[p.ball];const snapped=snapSnowPart(model,kind,c.x+(p.x+dx)*c.r,c.y+(p.y+dy)*c.r);
  return snapped?{...model,parts:model.parts.map(q=>q.kind===kind?snapped:q)}:model;
}
/** On a resized wrapping line, retain the same normalized coordinate, but
 * never cross a transparent gutter of a glyph by more than one sample. */
export function anchorIndex(tops:Float32Array,u:number):number|null{
  const at=clamp(Math.round(u*Math.max(1,tops.length-1)),0,tops.length-1);
  if(Number.isFinite(tops[at]))return at;
  for(const i of [at-1,at+1])if(i>=0&&i<tops.length&&Number.isFinite(tops[i]))return i;
  return null;
}
export function hitBandSample(tops:Float32Array,left:number,step:number,x:number,y:number,tolerance=16):{index:number;distance:number}|null{
  const at=Math.round((x-left)/step);
  if(at<0||at>=tops.length||Math.abs(x-left-at*step)>step*.52||!Number.isFinite(tops[at]))return null;
  const distance=Math.abs(tops[at]-y);return distance<=tolerance?{index:at,distance}:null;
}

export type FollowBand={key:string;x:number;step:number;tops:Float32Array;heights?:Float32Array;label:string};
export type OccupiedSurface={x:number;y:number;radius:number};
/** The fractional point is retained during locomotion and committed without
 * snapping between discrete samples. Reject an interpolation over a gap. */
export function resolveFollowPoint(band:FollowBand,anchor:SnowAnchor):SurfacePoint|null{
  const n=band.tops.length;if(!n)return null;
  const pos=clamp(anchor.u,0,1)*Math.max(1,n-1),a=Math.floor(pos),b=Math.min(n-1,a+1),t=pos-a;
  const y=(i:number)=>band.tops[i]-(band.heights?.[i]??0);
  if(Number.isFinite(band.tops[a])&&(t<.0001||Number.isFinite(band.tops[b]))){
    return {x:band.x+pos*band.step,y:t<.0001?y(a):y(a)*(1-t)+y(b)*t,anchor:{key:band.key,u:pos/Math.max(1,n-1)},label:band.label};
  }
  const at=anchorIndex(band.tops,anchor.u);
  return at===null?null:{x:band.x+at*band.step,y:y(at),anchor:{key:band.key,u:at/Math.max(1,n-1)},label:band.label};
}
export function snowSpaceFree(current:SurfacePoint,next:SurfacePoint,radius:number,occupied:readonly OccupiedSurface[]){
  for(const o of occupied){
    const min=radius+o.radius+3;
    if(Math.abs(next.y-o.y)>min*.8)continue;
    const a=Math.hypot(current.x-o.x,current.y-o.y),b=Math.hypot(next.x-o.x,next.y-o.y);
    // Do not squeeze followers through one another, but allow a pair
    // already manually placed close together to move apart.
    if(b<min&&b<a-.015)return false;
  }
  return true;
}
/** One physically supported step: adjoining finite samples only. A transfer
 * is accepted solely when two measured contour segments actually meet at
 * pixel scale. Never bridge a cut-out or leap to a disconnected card. */
export function nextSnowStep(bands:readonly FollowBand[],anchor:SnowAnchor,target:SurfacePoint,radius:number,occupied:readonly OccupiedSurface[]=[]):SurfacePoint|null{
  const b=bands.find(x=>x.key===anchor.key);if(!b)return null;
  const from=resolveFollowPoint(b,anchor);if(!from)return null;
  const diff=target.x-from.x,dir=Math.sign(diff),max=Math.max(1,b.tops.length-1);
  const distanceTo=(p:SurfacePoint)=>Math.hypot(p.x-target.x,p.y-target.y);
  if(distanceTo(from)<.35)return null;
  const pos=from.anchor.u*max,at=dir>0?Math.ceil(pos+.0001):Math.floor(pos-.0001);
  const within=dir!==0&&at>=0&&at<b.tops.length&&Number.isFinite(b.tops[at]);
  if(within){
    const next=resolveFollowPoint(b,{key:b.key,u:at/max})!;
    if(Math.abs(next.y-from.y)<=Math.max(8,b.step*1.8)&&distanceTo(next)<distanceTo(from)-.08){
      if(snowSpaceFree(from,next,radius,occupied))return next;
      // Never leapfrog a neighbor on an otherwise unobstructed ledge.
      return null;
    }
  }
  // Touching contours may be traversed without an airborne hop.
  if(target.anchor.key!==b.key&&dir!==0){
    let best:SurfacePoint|null=null,score=Infinity;
    for(const candidate of bands){
      if(candidate.key===b.key)continue;
      const k=Math.round((from.x-candidate.x)/candidate.step);
      for(const i of [k-1,k,k+1]){
        if(i<0||i>=candidate.tops.length||!Number.isFinite(candidate.tops[i]))continue;
        const p=resolveFollowPoint(candidate,{key:candidate.key,u:i/Math.max(1,candidate.tops.length-1)})!;
        const dx=(p.x-from.x)*dir,dy=Math.abs(p.y-from.y);
        if(dx<.15||dx>Math.min(3,Math.max(b.step,candidate.step)*.55)||dy>3||!snowSpaceFree(from,p,radius,occupied)||distanceTo(p)>=distanceTo(from))continue;
        const s=dx+dy+(candidate.key===target.anchor.key?0:2);if(s<score){best=p;score=s;}
      }
    }if(best)return best;
  }
  // A limited little hop is allowed only between actual measured supports.
  // A larger hole remains a hard stop. Downward hops can follow gravity
  // slightly further; nobody is teleported to the cursor or through a page.
  const maxX=clamp(radius*4.4,48,96),maxUp=clamp(radius*2.7,30,63),maxDown=clamp(radius*5.2,62,112);
  const reachable=(p:SurfacePoint)=>{
    const dx=p.x-from.x,dy=p.y-from.y;
    return Math.abs(dx)<=maxX&&dy>=-maxUp&&dy<=maxDown&&Math.hypot(dx,dy)>2.5&&distanceTo(p)<distanceTo(from)-3&&snowSpaceFree(from,p,radius,occupied);
  };
  if(reachable(target))return {...target,jump:true};
  let best:SurfacePoint|null=null,score=Infinity;
  for(const candidate of bands){
    const first=Math.max(0,Math.floor((from.x-maxX-candidate.x)/candidate.step)),last=Math.min(candidate.tops.length-1,Math.ceil((from.x+maxX-candidate.x)/candidate.step));
    for(let i=first;i<=last;i++){
      if(!Number.isFinite(candidate.tops[i]))continue;
      const p=resolveFollowPoint(candidate,{key:candidate.key,u:i/Math.max(1,candidate.tops.length-1)})!;
      if(!reachable(p))continue;
      const d=distanceTo(p)+Math.hypot(p.x-from.x,p.y-from.y)*.12;
      if(d<score){score=d;best=p;}
    }
  }
  return best?{...best,jump:true}:null;
}
export type GestureIntent="pending"|"follow"|"scroll";
export function classifySnowGesture(dx:number,dy:number,previous:GestureIntent):GestureIntent{
  if(previous!=="pending")return previous;
  if(Math.hypot(dx,dy)<8)return "pending";
  return Math.abs(dx)>Math.abs(dy)*1.18?"follow":"scroll";
}
