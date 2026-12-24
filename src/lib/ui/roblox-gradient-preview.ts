import type { UiNode } from "./schema";
import type { RobloxPropertyValue } from "./roblox-values";
type RGB = {r: number; g: number; b: number};
export type PreviewGradientStop = {time: number; color: RGB; transparency: number};
const white = {r:1,g:1,b:1};
const clamp = (n:number, a:number,b:number) => Math.max(a,Math.min(b,n));
function sample<T>(time:number, points: Array<{time:number;value:T}>, mix:(a:T,b:T,t:number)=>T):T {
  if(time<=points[0].time)return points[0].value;
  for(let i=1;i<points.length;i++){
    const point=points[i],previous=points[i-1];
    if(time<=point.time){
      const span=point.time-previous.time;
      return mix(previous.value,point.value,span<=0?0:(time-previous.time)/span);
    }
  }
  return points[points.length-1].value;
}
function component(node:UiNode,name:string):RobloxPropertyValue|undefined{return node.properties[name];}
export function gradientStops(node:UiNode):PreviewGradientStop[]{
  const rawColors=component(node,"Color");
  const rawTransparency=component(node,"Transparency");
  const colors=rawColors&&typeof rawColors==="object"&&rawColors.type==="ColorSequence"?
    rawColors.keypoints.map(p=>({time:p.time,value:p.color})):
    [{time:0,value:white},{time:1,value:white}];
  const transparency=rawTransparency&&typeof rawTransparency==="object"&&rawTransparency.type==="NumberSequence"?
    rawTransparency.keypoints.map(p=>({time:p.time,value:p.value})):
    [{time:0,value:0},{time:1,value:0}];
  const times=[...new Set([...colors.map(x=>x.time),...transparency.map(x=>x.time)])].sort((a,b)=>a-b);
  return times.map(time=>({
    time,
    color:sample(time,colors,(a,b,t)=>({r:a.r+(b.r-a.r)*t,g:a.g+(b.g-a.g)*t,b:a.b+(b.b-a.b)*t})),
    transparency:clamp(sample(time,transparency,(a,b,t)=>a+(b-a)*t),0,1)
  }));
}
export function gradientCss(node:UiNode,alpha=1):string|undefined{
  if(node.className!=="UIGradient"||node.properties.Enabled===false)return;
  const asEnum=(property:string,fallback:string)=>{
    const value=node.properties[property];
    return value&&typeof value==="object"&&value.type==="EnumItem"?value.value:fallback;
  };
  const mode=asEnum("Type","Linear");
  const tile=asEnum("TileMode","Clamp");
  const rotation=typeof node.properties.Rotation==="number"?node.properties.Rotation:0;
  const scale=typeof node.properties.Scale==="number"?Math.max(0.001,Math.abs(node.properties.Scale)):1;
  const position=node.properties.Offset&&typeof node.properties.Offset==="object"&&node.properties.Offset.type==="Vector2"
    ? node.properties.Offset:{x:0,y:0};
  const x=50+position.x*100,y=50+position.y*100;
  const colorStops=gradientStops(node);
  // Scale is a multiplier of the gradient extent: 0.5 occupies half its
  // normal range, whereas 2 extends over twice the range.
  const startPercent=50-50*scale;
  const spanPercent=100*scale;
  const repeated=tile==="Repeat"||tile==="Mirror";
  const stops=tile==="Mirror" ? [
    ...colorStops.map(stop=>({stop,progress:stop.time})),
    ...[...colorStops].reverse().slice(1).map(stop=>({stop,progress:2-stop.time}))
  ] : colorStops.map(stop=>({stop,progress:stop.time}));
  const list=stops.map(({stop,progress})=>{
    const position=startPercent+progress*spanPercent;
    return "rgba("+Math.round(stop.color.r*255)+","+Math.round(stop.color.g*255)+","+Math.round(stop.color.b*255)+","+
      (clamp(1-stop.transparency,0,1)*clamp(alpha,0,1)).toFixed(4)+") "+position.toFixed(3)+"%";
  }).join(", ");
  if(mode==="Radial"||mode==="Elliptical")
    return (repeated?"repeating-radial":"radial")+"-gradient("+(mode==="Radial"?"circle":"ellipse")+" at "+x+"% "+y+"%, "+list+")";
  if(mode==="Conical") return (repeated?"repeating-conic":"conic")+"-gradient(from "+rotation+"deg at "+x+"% "+y+"%, "+list+")";
  return (repeated?"repeating-linear":"linear")+"-gradient("+(90+rotation)+"deg, "+list+")";
}
