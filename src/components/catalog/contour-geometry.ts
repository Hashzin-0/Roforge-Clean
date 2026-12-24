export type Point = {x:number;y:number};
export type Bounds = {left:number;top:number;right:number;bottom:number};

/** Round every vertex, including concave ones, while respecting short edges. */
export function roundedPolygon(points:Point[],radius:number|number[]):string {
 if(points.length<3)return "";
 const corners=points.map((p,i)=>{
  const prev=points[(i+points.length-1)%points.length],next=points[(i+1)%points.length];
  const a=Math.hypot(prev.x-p.x,prev.y-p.y),b=Math.hypot(next.x-p.x,next.y-p.y);
  const r=Math.min(typeof radius==="number"?radius:radius[i]??5,a/2,b/2);
  const toward=(q:Point,d:number):Point=>d?{x:p.x+(q.x-p.x)*r/d,y:p.y+(q.y-p.y)*r/d}:p;
  return {p,entry:toward(prev,a),exit:toward(next,b)};
 });
 const xy=(p:Point)=>`${+p.x.toFixed(2)} ${+p.y.toFixed(2)}`;
 return `M ${xy(corners[0].entry)} `+corners.map((c,i)=>
  `${i?"L "+xy(c.entry)+" ":""}Q ${xy(c.p)} ${xy(c.exit)}`
 ).join(" ")+ " Z";
}

/** The two text areas share a border at the midpoint of the row gap. */
export function connectedDownloadPath(width:number,height:number,word:Bounds,label:Bounds,radius=18,inset=1):string {
 const mid=(word.bottom+label.top)/2;
 return roundedPolygon([
  {x:inset,y:inset},{x:word.right,y:inset},{x:word.right,y:mid},
  {x:width-inset,y:mid},{x:width-inset,y:height-inset},
  {x:label.left,y:height-inset},{x:label.left,y:mid},{x:inset,y:mid}
 ],radius);
}


/** Build a mitered recess around the measured seal group. */
export function sealContour(width:number,height:number,seal?:{left:number;right:number;bottom:number}):string{
 const left=seal?Math.max(16,seal.left-8):width-22;
 const right=seal?Math.min(width-12,seal.right+8):width-12;
 const depth=seal?Math.min(height/3,seal.bottom+7):0;
 const points=seal&&right>left+12&&depth>8?
  [{x:1,y:1},{x:left-6,y:1},{x:left+2,y:depth},{x:right-2,y:depth},{x:right+4,y:1},{x:width-1,y:1},{x:width-1,y:height-1},{x:1,y:height-1}]:
  [{x:1,y:1},{x:width-18,y:1},{x:width-1,y:18},{x:width-1,y:height-1},{x:1,y:height-1}];
 return roundedPolygon(points,seal?5:3);
}
