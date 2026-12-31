/** Browser projection of the approved Blender V2 fireworks, not the original
 * scene's 34 MB of repeated mesh triangles. Each compact record retains the
 * 3-D emissive star center or centerline, radius and original palette slot.
 * The exporter preserves all 100 V2 seeds and every particle. */
import data from "./fireworks-v2-data.json";
import {fireworkVisibility} from "./firework-canvas-visibility";

type Point = readonly [number,number,number];
export type V2Particle = {kind:"star"|"tube";color:number;radius:number;points:readonly Point[]};
export type V2Firework = {id:number;family:string;profile:string;ascent:readonly V2Particle[];burst:readonly V2Particle[]};
export type V2PaintOptions = {
  /** Burst center, and physical origin of ascent, in logical canvas pixels. */
  x:number;y:number;fromX:number;fromY:number;
  /** Full nominal radius in pixels (2 model units at Blender frame 40). */
  radius:number;
  /** 0..1: draw the climbing rocket/tail progressively. */
  ascent:number;
  /** <0: still climbing. 0..1: explode, drift with gravity, and fade. */
  burst:number;
  opacity?:number;
  /** Optional rotation around vertical axis, radians. Default matches Blender camera. */
  rotation?:number;
  /** Optional procedural loop substitute for the original ascent. */
  loopCount?:1|2;
  /** Cursor launches with insufficient headroom retain audio timing only. */
  hideAscent?:boolean;
};
export const V2_FIREWORK_COUNT=100;
export const v2FireworkFamilies:readonly string[]=data.families;
export const v2FireworkProfiles:readonly string[]=[...data.profiles,"Um looping","Dois loopings"];
export const FIREWORK_TAIL_COUNT=v2FireworkProfiles.length;
const cache=new Map<number,V2Firework>();
const signed=(v:number)=>(v&2048?v-4096:v)/400;
const palette=data.palette.map(rgb=>rgb.map(v=>Math.round(255*Math.min(1,Math.pow(v,1/2.2)))));
const color=(mi:number)=>`rgb(${palette[mi].join(",")})`;
const colors=palette.map((_,i)=>color(i));
export const v2FireworkColor=(index:number)=>colors[index]??colors[0];
// Shared 64px emissive sprites: rasterize once per V2 palette, rather
// than assigning shadowBlur or making a new gradient per spark/frame.
const glowSprites=new Map<number,HTMLCanvasElement>();
function glowSprite(slot:number){
  const cached=glowSprites.get(slot);if(cached)return cached;
  if(typeof document==="undefined")return;
  const canvas=document.createElement("canvas");canvas.width=canvas.height=64;
  const g=canvas.getContext("2d");if(!g)return;
  const rgb=palette[slot].join(","),gradient=g.createRadialGradient(32,32,0,32,32,32);
  gradient.addColorStop(0,"rgba(255,255,255,1)");
  gradient.addColorStop(.10,"rgba(255,255,255,.96)");
  gradient.addColorStop(.23,`rgba(${rgb},1)`);
  gradient.addColorStop(.38,`rgba(${rgb},.36)`);
  gradient.addColorStop(.62,`rgba(${rgb},.13)`);
  gradient.addColorStop(1,`rgba(${rgb},0)`);
  g.fillStyle=gradient;g.fillRect(0,0,64,64);glowSprites.set(slot,canvas);return canvas;
}
export function getV2Firework(id:number):V2Firework {
  if(!Number.isInteger(id)||id<0||id>=V2_FIREWORK_COUNT)throw new RangeError("Invalid V2 firework id");
  const cached=cache.get(id);if(cached)return cached;
  const item=data.variants[id],buffer=atob(item.geometry),ascent:V2Particle[]=[],burst:V2Particle[]=[];
  let offset=0;
  for(;offset<buffer.length;){
    const header=buffer.charCodeAt(offset++),radius=buffer.charCodeAt(offset++)/4000;
    const up=Boolean(header&128),tube=Boolean(header&64),color=header&15;
    const count=tube?(up?41:3):1,points:Point[]=[];
    for(let n=0;n<count;n++){
      const a=buffer.charCodeAt(offset++),b=buffer.charCodeAt(offset++),c=buffer.charCodeAt(offset++),d=buffer.charCodeAt(offset++),e=buffer.charCodeAt(offset++);
      points.push([signed(a|((b&15)<<8)),signed((b>>4)|(c<<4)),signed(d|((e&15)<<8))]);
    }
    (up?ascent:burst).push({kind:tube?"tube":"star",color,radius,points});
  }
  const model={id,family:data.families[item.family],profile:data.profiles[item.profile],ascent,burst};
  cache.set(id,model);return model;
}
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const smooth=(v:number)=>{v=clamp(v);return v*v*(3-2*v);};
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
/**
 * Actual closed loops in the plane of flight, not corkscrews or a sine wave.
 * A circle joins the straight sections with matching tangent and arc speed.
 * Along-flight coordinate temporarily decreases on the far side of each loop.
 * This pure normalized arclength function is also the Blender authoring rule.
 */
export function fireworkLoopPoint(progress:number,count:1|2,side=1):{along:number;lateral:number} {
  const radius=count===1?.155:.103;
  const locations=count===1?[.46]:[.28,.68];
  const circumference=2*Math.PI*radius;
  let length=clamp(progress)*(1+count*circumference),previous=0;
  for(let i=0;i<locations.length;i++){
    const anchor=locations[i],straight=anchor-previous;
    if(length<straight)return {along:previous+length,lateral:0};
    length-=straight;
    if(length<=circumference){
      const angle=length/radius;
      return {along:anchor+radius*Math.sin(angle),lateral:side*(i%2?-1:1)*radius*(1-Math.cos(angle))};
    }
    length-=circumference;previous=anchor;
  }
  return {along:Math.min(1,previous+length),lateral:0};
}
const loopPaths=new Map<string,readonly {along:number;lateral:number}[]>();
function sampledLoop(count:1|2,side:number){
  const key=`${count}/${side}`,old=loopPaths.get(key);if(old)return old;
  // 160 segments across the full arclength maintains subpixel curvature
  // at mobile size without adding persistent particles or DOM nodes.
  const samples=Array.from({length:161},(_,i)=>fireworkLoopPoint(i/160,count,side));
  loopPaths.set(key,samples);return samples;
}
export function v2BurstState(progress:number) {
  const t=clamp(progress);
  // Integrate a velocity damped by linear air resistance. The authored
  // full-size shape occurs at frame 40 (17/55); after that the stars keep
  // travelling outwards, ever more slowly. Never animate scale back to zero:
  // that reverses every trajectory and reconstructs the explosion in mid-air.
  const drag=3.8,full=17/55,launch=.0001;
  const scale=launch+(1-launch)*(-Math.expm1(-drag*t))/(-Math.expm1(-drag*full));
  // Gravity is independent of the radial expansion, and begins at launch.
  // Extinguish through opacity alone, retaining the outward momentum.
  const fall=1.08*t*t;
  const alpha=1-smooth((t-.40)/.60);
  return {scale,fall,alpha};
}
/** Draw all V2 particles without a DOM node, texture or per-particle gradient.
 * The camera projects Blender X/Z to screen X/Y; Y remains depth and can be
 * rotated into view. Three-point explosion trails are original quadratics. */
export function paintV2Firework(ctx:CanvasRenderingContext2D,model:V2Firework,o:V2PaintOptions):void {
  const radius=Math.max(0,o.radius),opacity=clamp(o.opacity??1);
  if(!radius||!opacity)return;
  const angle=o.rotation??0,c=Math.cos(angle),s=Math.sin(angle);
  const projectX=(p:Point)=>p[0]*c+p[1]*s;
  const progress=clamp(o.ascent),burst=o.burst>=0?v2BurstState(o.burst):null;
  const scale=radius/2;
  ctx.save();ctx.globalCompositeOperation="lighter";ctx.lineCap="round";
  const visible=fireworkVisibility(ctx);
  const star=(x:number,y:number,r:number,slot:number)=>{
    if(!visible(x,y,x,y,r*3.8))return;
    const sprite=glowSprite(slot);
    if(sprite){const rr=r*3.8;ctx.drawImage(sprite,x-rr,y-rr,2*rr,2*rr);}
    else {ctx.fillStyle=colors[slot];ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
  };
  // The rising geometry is stretched from launch point to burst center;
  // its original X/Y branch offsets and normalized Blender Z are retained.
  const riseAlpha=o.hideAscent?0:burst?clamp(1-o.burst*55/29):1;
  const dx=o.x-o.fromX,dy=o.y-o.fromY;
  const length=Math.hypot(dx,dy)||1,perpX=-dy/length,perpY=dx/length;
  const risePoint=(p:Point):[number,number]=>{const t=clamp((p[2]+3.5)/3.5);const off=projectX(p)*scale;return [o.fromX+dx*t+perpX*off,o.fromY+dy*t+perpY*off];};
  if(riseAlpha>0&&progress>0&&o.loopCount){
    const count=o.loopCount,side=model.id%2===0?1:-1,points=sampledLoop(count,side);
    const slot=model.ascent[0]?.color??model.burst[0]?.color??0;
    const toPixel=(p:{along:number;lateral:number}):[number,number]=>[
      o.fromX+dx*p.along+perpX*p.lateral*length,
      o.fromY+dy*p.along+perpY*p.lateral*length,
    ];
    const current=progress*(points.length-1),whole=Math.floor(current);
    const head=fireworkLoopPoint(progress,count,side),[hx,hy]=toPixel(head);
    ctx.strokeStyle=ctx.fillStyle=colors[slot];
    // Retained loop streak and older embers fade progressively behind
    // the head. No "height" test: the rocket may actually descend.
    ctx.globalAlpha=opacity*riseAlpha*.65;
    ctx.lineWidth=Math.max(.8,scale*.028);ctx.beginPath();
    for(let i=0;i<=whole;i++){
      const [x,y]=toPixel(points[i]);if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }
    ctx.lineTo(hx,hy);ctx.stroke();
    for(let i=0;i<=whole;i++){
      const q=points[i],age=progress-i/(points.length-1);
      const [x,y]=toPixel(q);
      const variation=.67+.33*Math.sin(i*7.913+model.id);
      ctx.globalAlpha=opacity*riseAlpha*(.25+.7*(1-age))*variation;
      const scatter=Math.sin(i*12.617+model.id)*Math.min(length*.011,scale*.09)*age;
      star(x+perpX*scatter,y+perpY*scatter+age*age*length*.028,
        Math.max(.4,scale*.019*variation),slot);
    }
    ctx.globalAlpha=opacity*riseAlpha;
    star(hx,hy,Math.max(1.2,scale*.045),slot);
  }else if(riseAlpha>0&&progress>0){
    ctx.globalAlpha=opacity*riseAlpha;
    for(const p of model.ascent){
      if(p.kind==="star"){
        const q=p.points[0],t=clamp((q[2]+3.5)/3.5);if(t>progress)continue;
        const [x,y]=risePoint(q),r=Math.max(.35,p.radius*scale);
        star(x,y,r,p.color);
      }else{
        ctx.strokeStyle=colors[p.color];ctx.lineWidth=Math.max(.48,p.radius*scale*1.6);ctx.beginPath();
        let prev:Point|undefined;
        for(const q of p.points){
          const t=(q[2]+3.5)/3.5;
          if(t>progress){if(prev){const before=(prev[2]+3.5)/3.5,k=clamp((progress-before)/(t-before));const [x,y]=risePoint([mix(prev[0],q[0],k),mix(prev[1],q[1],k),mix(prev[2],q[2],k)]);ctx.lineTo(x,y);}break;}
          const [x,y]=risePoint(q);if(prev)ctx.lineTo(x,y);else ctx.moveTo(x,y);prev=q;
        }
        ctx.stroke();
      }
    }
  }
  if(burst&&burst.alpha>0){
    const sz=scale*burst.scale,fall=scale*burst.fall;
    const pos=(p:Point):[number,number]=>[o.x+projectX(p)*sz,o.y-p[2]*sz+fall];
    ctx.globalAlpha=opacity*burst.alpha;
    for(const p of model.burst){
      const [a,b,d]=p.points;
      if(p.kind==="star"){
        const [x,y]=pos(a),r=Math.max(.35,p.radius*sz);
        star(x,y,r,p.color);
      }else{
        const [x,y]=pos(a),[mx,my]=pos(b),[ex,ey]=pos(d);
        const cx=2*mx-(x+ex)/2,cy=2*my-(y+ey)/2,width=Math.max(.45,p.radius*sz*1.7);
        if(!visible(Math.min(x,cx,ex),Math.min(y,cy,ey),Math.max(x,cx,ex),Math.max(y,cy,ey),width/2))continue;
        ctx.strokeStyle=colors[p.color];ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);
        ctx.quadraticCurveTo(cx,cy,ex,ey);ctx.stroke();
      }
    }
  }
  ctx.restore();
}
