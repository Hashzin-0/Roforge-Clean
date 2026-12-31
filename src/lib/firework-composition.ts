import {FIREWORK_TAIL_COUNT,getV2Firework,paintV2Firework,v2BurstState,v2FireworkColor,type V2PaintOptions,type V2Firework} from "./fireworks-v2";

import {fireworkVisibility} from "./firework-canvas-visibility";
import {NUMERAL_FORMS,numeralParticles,numeralPosition,numeralColor,numeralRockets,paintNumeralFirework,type NumeralForm} from "./fireworks-numerals";

export const FIREWORK_EFFECTS=["classic","glitter","cascade","strobe","multi","nested"] as const;
export type FireworkEffect=typeof FIREWORK_EFFECTS[number];
export type FireworkComposition={family:number;tail:number;effect:FireworkEffect;seed:number;scale:number;numberForm?:NumeralForm};
/** Tail, burst, and temporal effect are independent draws. Only an exact
 * repetition is avoided, so a familiar shape can return with a new tail. */
export function pickFireworkComposition(random:()=>number=Math.random,previous?:FireworkComposition,year?:number):FireworkComposition{
 const pick=(n:number)=>Math.min(n-1,Math.max(0,Math.floor(random()*n)));
 let result:FireworkComposition={family:0,tail:0,effect:"classic",seed:0,scale:1};
 for(let i=0;i<4;i++){
  result={family:pick(10),tail:pick(FIREWORK_TAIL_COUNT),effect:FIREWORK_EFFECTS[pick(FIREWORK_EFFECTS.length)],
   seed:pick(0x7fffffff),scale:.72+Math.max(0,Math.min(1,random()))*.58};
  // The approved numeral studies depict 2027. Never show stale year art in
  // another year's ceremony. They remain independent of the ascent profile.
  if(year===2027&&random()<.14){
   result.numberForm=NUMERAL_FORMS[pick(NUMERAL_FORMS.length)];
   if(result.effect==="nested"||result.effect==="multi")result.effect="classic";
  }
  if(!previous||result.family!==previous.family||result.tail!==previous.tail||result.effect!==previous.effect||result.numberForm!==previous.numberForm)break;
 }
 return result;
}
const hash=(seed:number,i:number)=>{
 let v=Math.imul(seed^(i*374761393),668265263);v=(v^(v>>>13))>>>0;return (Math.imul(v,1274126177)>>>0)/4294967296;
};
// The two new tails do not mutate or duplicate any approved V2 burst.
const burstProfile=(c:FireworkComposition)=>c.tail<10?c.tail:(c.seed>>>0)%10;
const loopCount=(c:FireworkComposition):1|2|undefined=>c.tail===10?1:c.tail===11?2:undefined;
export const compositionModel=(c:FireworkComposition)=>getV2Firework(burstProfile(c)*10+c.family);
const starCache=new WeakMap<V2Firework,V2Firework["burst"]>();
function burstStars(model:V2Firework){
 let stars=starCache.get(model);
 if(!stars){stars=model.burst.filter(p=>p.kind==="star");starCache.set(model,stars);}
 return stars;
}
// Per-flight deterministic attributes are computed once, never per spark per
// animation frame. Weak ownership releases them with the flight/composition.
type SparkVariation={r:number;r2:number;children:{k:number;life:number;offset:number}[]};
const variationCache=new WeakMap<FireworkComposition,{seed:number;model:V2Firework;effect:FireworkEffect;values:SparkVariation[]}>();
function sparkVariations(c:FireworkComposition,model:V2Firework){
 const cached=variationCache.get(c);
 if(cached&&cached.seed===c.seed&&cached.model===model&&cached.effect===c.effect)return cached.values;
 const count=c.effect==="strobe"?0:c.effect==="glitter"?2:3;
 const values=burstStars(model).map((_,i)=>({
  r:hash(c.seed,i),r2:hash(c.seed,i+1001),
  children:Array.from({length:count},(_,j)=>{
   const k=hash(c.seed,i*7+j+400);
   return {k,life:.55+.45*k,offset:hash(c.seed,i*11+j+800)-.5};
  }),
 }));
 variationCache.set(c,{seed:c.seed,model,effect:c.effect,values});
 return values;
}
type Child={x:number;y:number;radius:number;id:number;at:number};
function children(c:FireworkComposition,o:V2PaintOptions,model:V2Firework):Child[]{
 if(c.effect==="nested"){
  // A heart can bloom into a star; the inner figure is an actual V2
  // geometry model, not an overlaid symbol or text glyph.
  const family=c.family===7?6:c.family===6?7:((c.family+3)%10);
  const at=.35;
  return [{x:o.x,y:o.y+o.radius*.5*v2BurstState(at).fall,radius:o.radius*.43,id:burstProfile(c)*10+family,at}];
 }
 if(c.effect!=="multi")return [];
 const stars=burstStars(model);
 if(!stars.length)return [];
 const count=3+Math.floor(hash(c.seed,19)*4),result:Child[]=[];
 for(let i=0;i<count;i++){
  const p=stars[Math.floor((i+.3)*stars.length/count)%stars.length].points[0];
  const at=.28+i*.055,state=v2BurstState(at),angle=o.rotation??0,size=o.radius*.5;
  const px=p[0]*Math.cos(angle)+p[1]*Math.sin(angle);
  // A secondary charge is born at its parent's actual moving ember, not
  // at a fixed location inside the shell.
  result.push({x:o.x+px*size*state.scale,y:o.y-p[2]*size*state.scale+size*state.fall,
   radius:o.radius*(.17+hash(c.seed,i+60)*.13),id:((burstProfile(c)+i)%10)*10+(c.family+i+1)%10,at});
 }
 return result;
}
/** Carry the parent's velocity into the secondary bloom. Coordinates in
 * children() are launch positions; never pull a child back to the center. */
function childPosition(c:FireworkComposition,o:V2PaintOptions,child:Child,progress:number){
 const then=v2BurstState(child.at),now=v2BurstState(progress),size=o.radius*.5;
 const dy=size*then.fall;
 const ratio=now.scale/then.scale;
 return {x:o.x+(child.x-o.x)*ratio,
  y:o.y+(child.y-o.y-dy)*ratio+size*now.fall};
}
/** Returns the real locations and colors of secondary bursts for synchronized
 * light/sound. Call only when crossing their progress threshold. */
export function compositionChildren(c:FireworkComposition,o:V2PaintOptions){
 return children(c,o,compositionModel(c)).map(child=>({...child,color:v2FireworkColor(getV2Firework(child.id).burst[0]?.color??0)}));
}
export function compositionLightEvents(c:FireworkComposition,o:V2PaintOptions){
 const scaled={...o,radius:o.radius*c.scale},model=compositionModel(c);
 if(c.numberForm){
  const particles=numeralParticles(c.numberForm);
  const events=c.numberForm==="sequence"?numeralRockets().map(r=>({
   x:o.x+r.x*scaled.radius,y:o.y-r.z*scaled.radius,radius:scaled.radius*.22,
   at:r.at,color:numeralColor(r.color),energy:1.0
  })):[{x:o.x,y:o.y,radius:scaled.radius,at:0,color:numeralColor(particles[0].color),energy:1.15}];
  // Sample the very same animated Blender sparks, including the delayed digits.
  for(let i=0;i<9;i++){
   const s=particles[Math.floor(hash(c.seed,3000+i)*particles.length)],age=.35;
   const at=s.start+s.life*age,pos=numeralPosition(s,age,scaled);
   events.push({...pos,radius:scaled.radius*(.26+hash(c.seed,3100+i)*.2),at,color:numeralColor(s.color),energy:.32});
  }
  return events.sort((a,b)=>a.at-b.at);
 }
 const events:Array<{x:number;y:number;radius:number;at:number;color:string;energy:number}>=[
  {x:o.x,y:o.y,radius:scaled.radius,at:0,color:v2FireworkColor(model.burst[0]?.color??0),energy:1.2},
  ...compositionChildren(c,scaled).map(e=>({...e,energy:.9})),
 ];
 // Sample the same spatial stars that are actually painted. These small
 // moving pools of light follow falling embers and staggered glints, rather
 // than lighting the whole page or producing a uniform strobe.
 if(c.effect==="glitter"||c.effect==="cascade"||c.effect==="strobe"){
  const stars=burstStars(model);
  if(stars.length)for(let i=0;i<9;i++){
   const index=Math.floor(hash(c.seed,i+2700)*stars.length),star=stars[index],p=star.points[0];
   // Follow the same projected point, gravity and phase as the painted star.
   // A cascade's light falls with the ember; a strobe peaks at its own phase.
   const phase=hash(c.seed,index);
   const base=.16+i*.082;
   const at=c.effect==="strobe"?Math.min(.98,Math.max(.08,(Math.round(base*5+phase*2)-phase*2)/5)):base;
   const state=v2BurstState(at),size=scaled.radius*.5,angle=o.rotation??0;
   const x=o.x+(p[0]*Math.cos(angle)+p[1]*Math.sin(angle))*size*state.scale;
   const fall=c.effect==="cascade"?scaled.radius*at*at*(.32+.60*phase):0;
   const y=o.y-p[2]*size*state.scale+size*state.fall+fall;
   events.push({x,y,radius:scaled.radius*(.30+hash(c.seed,i+2900)*.23),at,
    color:v2FireworkColor(star.color),energy:c.effect==="strobe"?.43:.32});
  }
 }
 return events.sort((a,b)=>a.at-b.at);
}
export function paintFireworkComposition(ctx:CanvasRenderingContext2D,c:FireworkComposition,options:V2PaintOptions){
 const model=compositionModel(c),o={...options,radius:options.radius*c.scale};
 if(c.numberForm){
  // Preserve the selected V2 ascent; only the actual burst uses the
  // approved per-particle numeral geometry.
  const ascentFade=o.burst<0?1:Math.max(0,1-o.burst*4);
  if(c.numberForm==="sequence"){
   // Each digit launches separately, then blooms at its own authored time.
   const t=o.burst<0?-.33+.33*o.ascent:o.burst;
   numeralRockets().forEach((r,i)=>{
    const progress=Math.max(0,Math.min(1,(t-r.at+.33)/.33));
    const fade=Math.max(0,Math.min(1,1-(t-r.at)/.07));
    if(progress>0&&fade>0){
     const x=o.x+r.x*o.radius,y=o.y-r.z*o.radius;
     paintV2Firework(ctx,getV2Firework((burstProfile(c)*10+c.family+i)%100),{
      ...o,x,y,fromX:o.fromX,fromY:o.fromY,radius:o.radius*.2,ascent:progress,burst:-1,
      loopCount:loopCount(c),opacity:(o.opacity??1)*fade});
    }
   });
  }else if(ascentFade>0)paintV2Firework(ctx,model,{...o,burst:-1,ascent:o.burst<0?o.ascent:1,
   loopCount:loopCount(c),opacity:(o.opacity??1)*ascentFade});
  paintNumeralFirework(ctx,c.numberForm,o,c.effect);return;
 }
 // Subdued parent in the strobe case; independent points below carry the twinkle.
 paintV2Firework(ctx,model,{...o,loopCount:loopCount(c),opacity:(o.opacity??1)*(c.effect==="strobe"?.53:1)});
 if(o.burst<0)return;
 const p=Math.max(0,Math.min(1,o.burst)),state=v2BurstState(p),alpha=(o.opacity??1)*state.alpha;
 if(alpha<=0)return;
 if(c.effect==="multi"||c.effect==="nested"){
  for(const child of children(c,o,model)){
   if(p<child.at)continue;
   const q=(p-child.at)/(1-child.at),pos=childPosition(c,o,child,p);
   paintV2Firework(ctx,getV2Firework(child.id),{x:pos.x,y:pos.y,fromX:pos.x,fromY:pos.y,
    radius:child.radius,ascent:0,burst:q,opacity:o.opacity,rotation:o.rotation});
  }
  return;
 }
 if(c.effect==="classic")return;
 const stars=burstStars(model),variations=sparkVariations(c,model),scale=o.radius/2,angle=o.rotation??0,ca=Math.cos(angle),sa=Math.sin(angle);
 const age=Math.max(0,p-.12),visible=fireworkVisibility(ctx);
 ctx.save();ctx.globalCompositeOperation="lighter";ctx.lineCap="round";
 for(let i=0;i<stars.length;i++){
  const star=stars[i],q=star.points[0],{r,r2,children}=variations[i];
  const x=o.x+(q[0]*ca+q[1]*sa)*scale*state.scale,y=o.y-q[2]*scale*state.scale+scale*state.fall;
  const color=v2FireworkColor(star.color);
  if(c.effect==="strobe"){
   // A few small, out-of-phase twinkles, never a full-screen flash.
   const flicker=.5+.5*Math.cos((p*5+r*2)*Math.PI*2);
   const radius=Math.max(.6,star.radius*scale*(.55+.65*flicker));
   if(!visible(x,y,x,y,radius))continue;
   ctx.fillStyle=color;ctx.globalAlpha=alpha*(.12+.88*Math.pow(flicker,4));
   ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();
  }else{
   const fall=c.effect==="cascade"?o.radius*age*age*(.32+.60*r):o.radius*age*age*.14;
   const drift=(r2-.5)*o.radius*age*.13;
   let styled=false;
   for(let j=0;j<children.length;j++){
    const {k,life,offset}=children[j];if(age>life)continue;
    const sx=x+drift+offset*o.radius*age*.16;
    const sy=y+fall+age*(j+1)*o.radius*.027;
    const radius=Math.max(.48,star.radius*scale*.42),width=Math.max(.55,star.radius*scale*.42);
    const tail=c.effect==="cascade"?o.radius*age*.045:0;
    if(!visible(sx,sy-tail,sx,sy,Math.max(radius,width/2)))continue;
    if(!styled){ctx.fillStyle=color;if(c.effect==="cascade")ctx.strokeStyle=color;styled=true;}
    const twinkle=c.effect==="glitter"?(.25+.75*Math.pow(.5+.5*Math.cos((p*4+k)*Math.PI*2),3)):1;
    ctx.globalAlpha=alpha*(1-age/life)*twinkle*.8;
    if(c.effect==="cascade"){
     ctx.lineWidth=width;
     ctx.beginPath();ctx.moveTo(sx,sy-o.radius*age*.045);ctx.lineTo(sx,sy);ctx.stroke();
    }
    ctx.beginPath();ctx.arc(sx,sy,radius,0,Math.PI*2);ctx.fill();
   }
  }
 }
 ctx.restore();
}
