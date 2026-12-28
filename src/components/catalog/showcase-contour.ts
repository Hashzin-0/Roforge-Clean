import {roundedPolygon,type Point} from "./contour-geometry";

export type ShowcaseGeometry={outline:string;art:string;width:number;height:number;tagCut:number;tagEdge:string};

/** Match the measured recesses used by the catalog preview. The image has its
 * own avatar recess while the surface extends to the left edge of the rail. */
export function showcaseContour(width:number,height:number,sealWidth:number,tagWidth:number,railTop:number,railBottom:number,sealInset=17,compact=false):ShowcaseGeometry{
 const right=width-1,bottom=height-1,left=compact?28:36,notch=compact?38:49;
 const sealDepth=compact?25:31,tagDepth=compact?29:37,avatarRise=compact?30:47;
 const avatarRun=compact?34:46,topFloor=compact?23:48;
 const sealRight=Math.min(right-2,width-sealInset+6),sealLeft=width-sealInset-sealWidth-6;
 const base:Point[]=sealWidth>0?[
  {x:left,y:1},{x:sealLeft-6,y:1},{x:sealLeft,y:sealDepth},
  {x:sealRight,y:sealDepth},{x:Math.min(right,sealRight+5),y:1},{x:right,y:1}
 ]:[{x:left,y:1},{x:right,y:1}];
 const tagLeft=Math.max(left+(compact?12:55),width-1-tagWidth-12);
 const corner:Point[]=tagWidth>0?[
  {x:right,y:height-tagDepth},{x:tagLeft+7,y:height-tagDepth},
  {x:tagLeft,y:height-tagDepth+9},{x:tagLeft,y:bottom}
 ]:[{x:right,y:bottom}];
 const top=Math.max(topFloor,railTop-6),low=Math.min(height-9,railBottom+6);
 const rest:Point[]=[{x:left,y:bottom},{x:left,y:low+5},{x:notch,y:low-3},
  {x:notch,y:top+5},{x:left,y:top-3}];
 const points=[...base,...corner,...rest];
 const radii:number[]=points.map(p=>p.x===notch?2:p.x===right?8:5);radii[0]=compact?15:22;
 const outline=roundedPolygon(points,radii);
 const imagePoints=[{x:left+avatarRun,y:1},...base.slice(1),...corner,...rest,{x:left,y:avatarRise},{x:left+avatarRun,y:avatarRise}];
 const art=roundedPolygon(imagePoints,[5,...radii.slice(1),5,22]);
 const tagEdge=tagWidth>0?`M ${right} ${height-tagDepth-16} L ${right} ${height-tagDepth-7} Q ${right} ${height-tagDepth} ${right-7} ${height-tagDepth} H ${tagLeft+12} Q ${tagLeft} ${height-tagDepth} ${tagLeft} ${height-tagDepth+12} V ${bottom-6}`:"";
 return {outline,art,width,height,tagCut:tagWidth?width-1-tagLeft:0,tagEdge};
}

// Ease most of the travel into the first half, then let the edge recoil once.
export function interpolateTagWidth(from:number,to:number,progress:number,limit:number) {
 const t=Math.max(0,Math.min(1,progress));
 const shift=t===1?1:1-Math.pow(1-t,3)*Math.cos(t*Math.PI*1.6);
 return Math.max(0,Math.min(limit,from+(to-from)*shift));
}
