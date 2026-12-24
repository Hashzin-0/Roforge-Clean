import {roundedPolygon,type Point} from "./contour-geometry";

export type ShowcaseGeometry={outline:string;art:string;width:number;height:number;tagCut:number};

/** Match the measured recesses used by the catalog preview. The image has its
 * own avatar recess while the surface extends to the left edge of the rail. */
export function showcaseContour(width:number,height:number,sealWidth:number,tagWidth:number,railTop:number,railBottom:number):ShowcaseGeometry{
 const right=width-1,bottom=height-1,left=36,notch=49;
 const sealRight=width-17+8,sealLeft=width-17-sealWidth-8;
 const base:Point[]=sealWidth>0?[
  {x:left,y:1},{x:sealLeft-6,y:1},{x:sealLeft+2,y:31},
  {x:sealRight-2,y:31},{x:sealRight+4,y:1},{x:right,y:1}
 ]:[{x:left,y:1},{x:right,y:1}];
 const tagLeft=Math.max(left+55,width-1-tagWidth-12);
 const corner:Point[]=tagWidth>0?[
  {x:right,y:height-37},{x:tagLeft+7,y:height-37},
  {x:tagLeft,y:height-28},{x:tagLeft,y:bottom}
 ]:[{x:right,y:bottom}];
 const top=Math.max(48,railTop-6),low=Math.min(height-9,railBottom+6);
 const rest:Point[]=[{x:left,y:bottom},{x:left,y:low+5},{x:notch,y:low-3},
  {x:notch,y:top+5},{x:left,y:top-3}];
 const points=[...base,...corner,...rest];
 const radii:number[]=points.map(p=>p.x===notch?2:p.x===right?8:5);radii[0]=22;
 const outline=roundedPolygon(points,radii);
 const imagePoints=[{x:left+46,y:1},...base.slice(1),...corner,...rest,{x:left,y:47},{x:left+46,y:47}];
 const art=roundedPolygon(imagePoints,[5,...radii.slice(1),5,22]);
 return {outline,art,width,height,tagCut:tagWidth?tagWidth+12:0};
}
