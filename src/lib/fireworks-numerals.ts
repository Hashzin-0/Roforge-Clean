/** Editable Blender-authored 2027 studies. The packed data stores six sampled
 * 3-D positions and the individual start, life, color, radius and trail of each
 * spark. These are particles, not a text overlay or an image of a numeral. */
import data from "./fireworks-numerals-data.json";
import {fireworkVisibility} from "./firework-canvas-visibility";
import type {V2PaintOptions} from "./fireworks-v2";

export const NUMERAL_FORMS=["plain","heart","star","cascade","sequence"] as const;
export type NumeralForm=typeof NUMERAL_FORMS[number];
const names:Record<NumeralForm,keyof typeof data>={
 plain:"2027 inteiro",heart:"2027 no coração",star:"2027 na estrela",cascade:"2027 cascata e estrobo",sequence:"Sequência 2→0→2→7"
};
const palette=[[1,.08,.18],[1,.65,.12],[.14,.65,1],[.6,.14,1],[.14,1,.53],[1,.95,.77],[1,.27,.65]]
 .map(rgb=>rgb.map(v=>Math.round(255*Math.pow(v,1/2.2))));
const colors=palette.map(rgb=>`rgb(${rgb.join(",")})`);
const times=[0,.22,.45,.66,.84,1];
type Point=readonly [number,number,number];
type Spark={start:number;life:number;color:number;kind:number;r:number;trail:number;path:Point[]};
const cache=new Map<NumeralForm,Spark[]>();
export function numeralParticles(form:NumeralForm):readonly Spark[]{
 const old=cache.get(form);if(old)return old;
 const item=data[names[form]],raw=atob(item.data),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
 const view=new DataView(bytes.buffer),out:Spark[]=[];
 for(let offset=0;offset<bytes.length;offset+=46){
  const start=view.getUint16(offset,true)/65535,life=view.getUint16(offset+2,true)/65535;
  const color=view.getUint8(offset+4),kind=view.getUint8(offset+5);
  const r=view.getUint16(offset+6,true)/65535/4,trail=view.getUint16(offset+8,true)/65535/4;
  const path:Point[]=times.map((_,i)=>[0,1,2].map(j=>view.getInt16(offset+10+(i*3+j)*2,true)/8192) as unknown as Point);
  out.push({start,life,color,kind,r,trail,path});
 }
 cache.set(form,out);return out;
}
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
/** Cubic interpolation preserves smooth, ballistic Blender trajectories. */
export function numeralPoint(s:Spark,age:number):Point{
 const t=clamp(age);let i=0;
 while(i<times.length-2&&t>times[i+1])i++;
 const a=s.path[i],b=s.path[i+1],prev=s.path[Math.max(0,i-1)],next=s.path[Math.min(times.length-1,i+2)];
 const d=times[i+1]-times[i],u=clamp((t-times[i])/d),u2=u*u,u3=u2*u;
 const k0=2*u3-3*u2+1,k1=u3-2*u2+u,k2=-2*u3+3*u2,k3=u3-u2;
 const component=(k:number)=>{
  const m0=(b[k]-prev[k])/(times[i+1]-times[Math.max(0,i-1)])*d;
  const m1=(next[k]-a[k])/(times[Math.min(times.length-1,i+2)]-times[i])*d;
  return k0*a[k]+k1*m0+k2*b[k]+k3*m1;
 };
 return [component(0),component(1),component(2)];
}
export function numeralPosition(s:Spark,t:number,o:V2PaintOptions){
 const p=numeralPoint(s,t),angle=o.rotation??0;
 return {x:o.x+(p[0]*Math.cos(angle)+p[1]*Math.sin(angle))*o.radius,
  y:o.y-p[2]*o.radius};
}
/** The four digit studies have four independent rockets and burst times.
 * Their centers come from the start of the actual Blender particle paths. */
type NumeralRocket={x:number;z:number;at:number;color:number;count:number};
let rockets:NumeralRocket[]|undefined;
export function numeralRockets(){
 if(rockets)return rockets;
 const groups:Array<{x:number;z:number;at:number;color:number;count:number}> =
  Array.from({length:4},()=>({x:0,z:0,at:1,color:0,count:0}));
 for(const s of numeralParticles("sequence")){
  const p=s.path[0],i=Math.max(0,Math.min(3,Math.round((p[0]+.75)/.5))),g=groups[i];
  g.x+=p[0];g.z+=p[2];g.at=Math.min(g.at,s.start);g.color=s.color;g.count++;
 }
 rockets=groups.map(g=>({...g,x:g.x/Math.max(1,g.count),z:g.z/Math.max(1,g.count)}));
 return rockets;
}
export function numeralColor(index:number){return colors[index]??colors[0];}
const sprites=new Map<number,HTMLCanvasElement>();
function sprite(index:number){
 let canvas=sprites.get(index);if(canvas)return canvas;
 if(typeof document==="undefined")return undefined;
 canvas=document.createElement("canvas");canvas.width=canvas.height=48;
 const ctx=canvas.getContext("2d");if(!ctx)return undefined;
 const rgb=palette[index]??palette[0],g=ctx.createRadialGradient(24,24,0,24,24,24);
 g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(.13,"rgba(255,255,255,.98)");
 g.addColorStop(.28,`rgba(${rgb.join(",")},.9)`);g.addColorStop(.55,`rgba(${rgb.join(",")},.25)`);
 g.addColorStop(1,`rgba(${rgb.join(",")},0)`);ctx.fillStyle=g;ctx.fillRect(0,0,48,48);
 sprites.set(index,canvas);return canvas;
}
export function paintNumeralFirework(ctx:CanvasRenderingContext2D,form:NumeralForm,o:V2PaintOptions,effect:string){
 if(o.burst<0||o.radius<=0)return;
 ctx.save();ctx.globalCompositeOperation="lighter";ctx.lineCap="round";
 const progress=clamp(o.burst),opacity=o.opacity??1,visible=fireworkVisibility(ctx);
 const angle=o.rotation??0,ca=Math.cos(angle),sa=Math.sin(angle);
 const position=(s:Spark,t:number)=>{const p=numeralPoint(s,t);return {x:o.x+(p[0]*ca+p[1]*sa)*o.radius,y:o.y-p[2]*o.radius};};
 for(const s of numeralParticles(form)){
  const age=(progress-s.start)/Math.max(.001,s.life);if(age<=0||age>=1)continue;
  const pos=position(s,age),prev=position(s,Math.max(0,age-.015));
  const dx=pos.x-prev.x,dy=pos.y-prev.y,len=Math.hypot(dx,dy)||1;
  const r=Math.max(.35,s.r*o.radius),tail=Math.max(.6,s.trail*o.radius*(1-age*.8)),width=Math.max(.45,r*.62);
  const tx=pos.x-dx/len*tail,ty=pos.y-dy/len*tail;
  if(!visible(Math.min(pos.x,tx),Math.min(pos.y,ty),Math.max(pos.x,tx),Math.max(pos.y,ty),Math.max(r*3.4,width/2)))continue;
  const rise=Math.min(1,age/.22),fade=age>.66?(1-age)/.34:1;
  const blink=s.kind===1||effect==="strobe"?(.15+.85*Math.pow(.5+.5*Math.cos(age*31+s.color*1.7),4)):
   s.kind===2||effect==="glitter"?(.28+.72*Math.pow(.5+.5*Math.cos(age*43+s.r*900),3)):1;
  ctx.globalAlpha=clamp(opacity*rise*fade*blink);
  ctx.strokeStyle=numeralColor(s.color);ctx.lineWidth=width;
  ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(pos.x,pos.y);ctx.stroke();
  const glow=sprite(s.color);
  if(glow){const rr=r*3.4;ctx.drawImage(glow,pos.x-rr,pos.y-rr,rr*2,rr*2);}
  else{ctx.fillStyle=numeralColor(s.color);ctx.beginPath();ctx.arc(pos.x,pos.y,r,0,Math.PI*2);ctx.fill();}
 }
 ctx.restore();
}
