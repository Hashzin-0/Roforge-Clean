export type FracturePoint={x:number;y:number};
const segments=32;
const contour=(origin:FracturePoint,radius:number)=>{
 const amp=Math.min(24,radius*.10);
 return Array.from({length:segments},(_,i)=>{
  const theta=i*Math.PI*2/segments;
  const offset=(Math.sin(i*2.31)+.52*Math.cos(i*1.43)+.21*Math.sin(i*.61))*amp;
  const r=Math.max(0,radius+offset);
  return {x:origin.x+Math.cos(theta)*r,y:origin.y+Math.sin(theta)*r};
 });
};
const positions=(points:FracturePoint[])=>points.map(({x,y})=>x.toFixed(1)+"px "+y.toFixed(1)+"px").join(",");
export const fractureBounds=(point:FracturePoint,width:number,height:number)=>{
 const origin={x:Math.max(0,Math.min(width,point.x)),y:Math.max(0,Math.min(height,point.y))};
 return {origin,radius:Math.hypot(Math.max(origin.x,width-origin.x),Math.max(origin.y,height-origin.y))*1.02+84};
};
export const fractureClip=(point:FracturePoint,radius:number)=>"polygon("+positions(contour(point,radius))+")";
export function fractureEdge(point:FracturePoint,radius:number,thickness:number){
 const outer=contour(point,radius+thickness*.5),inner=contour(point,Math.max(0,radius-thickness*.5)).reverse();
 return "polygon(evenodd,"+positions([...outer,outer[0],inner[0],...inner,inner[0],outer[0]])+")";
}
