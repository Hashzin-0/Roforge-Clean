export type LetterSweep = "left" | "right" | "center";

/** Sides describe where the wave starts, not where it travels. */
export function letterSweepStep(length:number,index:number,from:LetterSweep){
 if(from==="left")return index;
 if(from==="right")return length-1-index;
 // In even words, both median letters have step zero.
 return Math.floor(Math.abs(index-(length-1)/2));
}

export function sourceSweep(index:number,length:number):LetterSweep{
 return index===0?"left":index===length-1?"right":"center";
}

export function impactSweep(originX:number,targetX:number,originIndex:number,targetIndex:number):Exclude<LetterSweep,"center">{
 return originX===targetX?(originIndex<targetIndex?"left":"right"):originX<targetX?"left":"right";
}

export function lowerMetric(value:number,original:number,heldPulses:number){
 const pressure=Math.min(1,Math.max(0,(heldPulses-2)/8));
 const damage=1+Math.floor(Math.max(0,original)*pressure*pressure/16);
 return Math.max(Number.MIN_SAFE_INTEGER,value-damage);
}

export function recoverMetric(value:number,original:number){
 if(value>=original)return original;
 return Math.min(original,value+Math.max(1,Math.ceil((original-value)/10)));
}

export type Point=[number,number];
export function lightning(a:Point,b:Point,random:()=>number=Math.random){
 const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy)||1;
 const angle=Math.atan2(dy,dx)*180/Math.PI;
 type Knot={x:number;y:number};
 const count=Math.max(6,Math.min(18,Math.round(length/22)));
 const amplitude=Math.min(24,Math.max(9,length*.095));
 const points:Knot[]=[{x:0,y:0}];
 let side=random()<.5?-1:1;
 for(let i=1;i<count;i++){
  const t=(i+(random()-.5)*.58)/count;
  const envelope=Math.pow(Math.sin(Math.PI*t),.55);
  const y=side*amplitude*(.38+random()*.8)*envelope;
  const previous=points[points.length-1],x=t*length;
  // A smaller, independently varied kink interrupts some of the long strokes.
  if(random()<.48){
   const u=.35+random()*.3;
   points.push({x:previous.x+(x-previous.x)*u,y:previous.y+(y-previous.y)*u+(random()-.5)*amplitude*.46*envelope});
  }
  points.push({x,y});
  if(random()<.83)side*=-1;
 }
 points.push({x:length,y:0});
 const line=points.map((p,i)=>(i?"L":"M")+p.x.toFixed(2)+" "+p.y.toFixed(2)).join(" ");
 // One closed, irregular silhouette follows the same center path.
 const upper:Knot[]=[],lower:Knot[]=[];
 const sineEnvelope=(i:number)=>i===0||i===points.length-1?0:Math.max(0,Math.sin(Math.PI*(i/(points.length-1))));
 points.forEach((p,i)=>{
  const taper=Math.pow(sineEnvelope(i),.45);
  const thickness=taper*(1.4+random()*2.8);
  upper.push({x:p.x,y:p.y-thickness*(.6+random()*.65)});
  lower.push({x:p.x,y:p.y+thickness*(.6+random()*.65)});
 });
 const edge=[...upper,...lower.reverse()];
 const ribbon=edge.map((p,i)=>(i?"L":"M")+p.x.toFixed(2)+" "+p.y.toFixed(2)).join(" ")+" Z";
 const extent=amplitude*2+12;
 const coreEdge=[...points.map((p,i)=>({x:p.x,y:p.y-sineEnvelope(i)*.85})),
  ...points.map((p,i)=>({x:p.x,y:p.y+sineEnvelope(i)*.85})).reverse()];
 const core=coreEdge.map((p,i)=>(i?"L":"M")+p.x.toFixed(2)+" "+p.y.toFixed(2)).join(" ")+" Z";
 return {transform:`translate(${a[0]} ${a[1]}) rotate(${angle})`,length,extent,line,ribbon,core};
}
