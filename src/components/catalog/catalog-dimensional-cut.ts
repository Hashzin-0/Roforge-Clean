import {catalogChipMotionAllowed,type ChipKind} from "./catalog-chip-motion";
import {dimensionalCutReady,dimensionalSpriteKeyframes,dimensionalSprites,warmDimensionalCut} from "./catalog-dimensional-sprite";
export {warmDimensionalCut} from "./catalog-dimensional-sprite";

type Point={x:number;y:number};
const WAVE_MS=1020;
const ASPECT=.8;
const TURN=Math.PI*2;
// One negative layer at a time. Individual diagonal cuts still play if a
// previous wave is crossing the page; overlapping inversions would cancel.
let activeWave:HTMLElement|undefined;
const cleanupDimensions=new Set<()=>void>();
export function cancelDimensionalEffects(){cleanupDimensions.forEach(cancel=>cancel());}

export function dimensionalFront(center:Point,viewport:{width:number;height:number},angle:number){
 const ca=Math.cos(angle),sa=Math.sin(angle);
 const reach=Math.max(...[0,viewport.width].flatMap(x=>[0,viewport.height].map(y=>{
  const dx=x-center.x,dy=y-center.y;
  return Math.hypot(dx*ca+dy*sa,(-dx*sa+dy*ca)/ASPECT);
 })))+8;
 const front=(progress:number)=>{
  const t=Math.max(0,Math.min(1,progress));
  return {outer:1+(reach+reach*.21)*t,inner:Math.max(.01,reach*((t-.17)/.83))};
 };
 return {reach,front,clip(progress:number){
  const {outer,inner}=front(progress);
  const ring=(radius:number,reverse:boolean)=>Array.from({length:41},(_,i)=>{
   const phase=(reverse?-i:i)*TURN/40;
   const x=radius*Math.cos(phase),y=radius*ASPECT*Math.sin(phase);
   return `${(center.x+x*ca-y*sa).toFixed(1)}px ${(center.y+x*sa+y*ca).toFixed(1)}px`;
  });
  // Both loops close at the same angle. The repeated bridge has zero area.
  return `polygon(evenodd, ${[...ring(outer,false),...ring(inner,true),ring(outer,false)[0]].join(",")})`;
 }};
}

function release(node:HTMLElement,animation:Animation,done?:()=>void){
 let removed=false;
 const remove=()=>{
  if(removed)return;removed=true;
  animation.onfinish=animation.oncancel=null;node.remove();cleanupDimensions.delete(cancel);done?.();
 };
 const cancel=()=>{animation.cancel();remove();};
 cleanupDimensions.add(cancel);
 animation.onfinish=animation.oncancel=remove;
}

function dimensionalAnchor(chip:HTMLElement){
 if(!catalogChipMotionAllowed()||!chip.animate)return;
 const box=chip.getBoundingClientRect();
 const viewport={width:window.innerWidth,height:window.innerHeight};
 if(!box.width||!box.height||box.right<=0||box.bottom<=0||box.left>=viewport.width||box.top>=viewport.height)return;
 const center={x:box.left+box.width/2,y:box.top+box.height/2};
 const angle=Math.atan2(-box.height,box.width);
 return {box,viewport,center,angle};
}

export function openDimensionalCut(chip:HTMLElement,kind:ChipKind){
 const anchor=dimensionalAnchor(chip);if(!anchor)return;
 const {box,center,angle}=anchor;
 const fracture=document.createElement("i"),line=document.createElement("i");
 fracture.className="rf-dimensional-fracture";
 fracture.dataset.kind=kind;
 fracture.setAttribute("aria-hidden","true");
 const cutLength=Math.hypot(box.width,box.height)+(kind==="tag"?Math.max(32,box.height*1.55):12);
 // Prefer the approved Blender strike when its atlas is decoded. An offline
 // or slow first visit retains the original strike instead of a blank effect.
 warmDimensionalCut(kind);
 if(dimensionalCutReady(kind)){
  const sprite=dimensionalSprites[kind],width=cutLength/sprite.tipSpan;
  fracture.dataset.sprite="blender-v3";
  Object.assign(fracture.style,{left:center.x+"px",top:center.y+"px",width:width+"px",
   height:(width*sprite.height/sprite.width)+"px",transform:`translate(-50%,-50%) rotate(${angle}rad)`});
  line.className="rf-dimensional-sprite-crop";
  const sheet=document.createElement("i");
  sheet.className="rf-dimensional-sprite-sheet";
  Object.assign(sheet.style,{width:(100*sprite.atlasWidth/sprite.width)+"%",
   height:(100*sprite.atlasHeight/sprite.height)+"%",backgroundImage:`url("${sprite.url}")`});
  line.append(sheet);fracture.append(line);document.body.append(fracture);
  release(fracture,sheet.animate(dimensionalSpriteKeyframes(kind),{duration:430,easing:"linear",fill:"both"}));
 }else{
  Object.assign(fracture.style,{left:center.x+"px",top:center.y+"px",width:cutLength+"px",transform:`translate(-50%,-50%) rotate(${angle}rad)`});
  fracture.append(line);document.body.append(fracture);
  release(fracture,line.animate([
   {clipPath:"inset(-18px 100% -18px -6px)",opacity:0},
   {clipPath:"inset(-18px 0 -18px -6px)",opacity:1,offset:.28},
   {clipPath:"inset(-18px 0 -18px 19%)",opacity:.68,offset:.54},
   {clipPath:"inset(-18px -6px -18px 99%)",opacity:0},
  ],{duration:430,easing:"cubic-bezier(.25,.72,.23,1)",fill:"both"}));
 }

 // The tag's negative belongs to its completed arrival. Seals keep their original timing.
 if(kind==="seal")openDimensionalWave(chip);
}

export function openDimensionalWave(chip:HTMLElement){
 const anchor=dimensionalAnchor(chip);if(!anchor)return;
 const {viewport,center,angle}=anchor;
 if(activeWave?.isConnected||!CSS.supports("clip-path","polygon(evenodd, 0 0, 4px 0, 0 4px)")||
    !(CSS.supports("backdrop-filter","invert(1)")||CSS.supports("-webkit-backdrop-filter","invert(1)")))return;
 const wave=document.createElement("i"),field=dimensionalFront(center,viewport,angle);
 wave.className="rf-dimensional-wave";
 wave.setAttribute("aria-hidden","true");
 document.body.append(wave);
 activeWave=wave;
 const keyframes=Array.from({length:13},(_,i)=>{
  const t=i/12;
  // Show the front as it leaves the cut, then let the trailing edge carry
  // away the negative. No page-wide filter or reset is applied to the body.
  return {offset:t,clipPath:field.clip(t),opacity:Math.min(t*8,1,(1-t)*5)*.86};
 });
 release(wave,wave.animate(keyframes,{duration:WAVE_MS,easing:"linear",fill:"both"}),()=>{if(activeWave===wave)activeWave=undefined;});
}
