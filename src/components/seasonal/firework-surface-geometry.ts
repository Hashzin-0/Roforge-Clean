import {cornerDepth,cssLength} from "./snow-surface-geometry";

/** A separate canvas cannot rely on the browser's DOM clipping/opacity.
 * Reconstruct visibility down the ancestry, including closed native details. */
export function paintBranchOpacity(el:Element,style:CSSStyleDeclaration,ancestorOpacity:number){
 const parent=el.parentElement;
 const closedDetails=parent?.tagName==="DETAILS"&&!parent.hasAttribute("open")&&el.tagName!=="SUMMARY";
 if(el.hasAttribute("hidden")||el.tagName==="DIALOG"&&!el.hasAttribute("open")||
  style.display==="none"||style.visibility==="hidden"||style.contentVisibility==="hidden"||closedDetails)return 0;
 return ancestorOpacity*Math.max(0,Math.min(1,Number(style.opacity)||0));
}

export function hasPaint(color:string){
 return color!==""&&color!=="transparent"&&!/(?:,|\/)\s*0(?:\.0+)?\s*\)$/.test(color);
}
export function surfacePaint(style:CSSStyleDeclaration){
 const fill=hasPaint(style.backgroundColor)||style.backgroundImage!=="none"&&style.backgroundImage!=="";
 const border=["Top","Right","Bottom","Left"].some(side=>{
  const k=side as "Top"|"Right"|"Bottom"|"Left";
  return parseFloat(style[`border${k}Width`])>0&&style[`border${k}Style`]!=="none"&&hasPaint(style[`border${k}Color`]);
 });
 // Background clipped to letters is not a painted rectangular surface.
 return {fill:fill&&!style.backgroundClip.includes("text"),border};
}
const token=(s:string)=>s.match(/calc\([^)]*\)|[^\s]+/g)??[];
export function clipShape(source:string,w:number,h:number):Path2D|null{
 const value=source.trim();
 const path=value.match(/^path\(\s*(?:(?:evenodd|nonzero)\s*,\s*)?["'](.*)["']\s*\)/);
 if(path)return new Path2D(path[1]);
 const polygon=value.match(/^polygon\((.*)\)/);
 if(polygon){
  const list=polygon[1].replace(/^(evenodd|nonzero)\s*,\s*/,"").split(",").map(p=>token(p.trim()));
  let rounding=0;
  if(list[0]?.[0]==="round"){rounding=cssLength(list[0]?.[1]||"0",Math.min(w,h));list.shift();}
  if(list.length<3||list.some(p=>p.length!==2))return null;
  const pts=list.map(([x,y])=>({x:cssLength(x||"0",w),y:cssLength(y||"0",h)}));
  const p=new Path2D();
  for(let i=0;i<pts.length;i++){
   const a=pts[(i+pts.length-1)%pts.length],b=pts[i],c=pts[(i+1)%pts.length];
   const before=Math.hypot(a.x-b.x,a.y-b.y)||1,after=Math.hypot(c.x-b.x,c.y-b.y)||1;
   const r=Math.min(rounding,before/2,after/2),x=b.x+(a.x-b.x)*r/before,y=b.y+(a.y-b.y)*r/before;
   if(i===0)p.moveTo(x,y);else p.lineTo(x,y);
   p.quadraticCurveTo(b.x,b.y,b.x+(c.x-b.x)*r/after,b.y+(c.y-b.y)*r/after);
  }
  p.closePath();return p;
 }
 const p=new Path2D();
 const circle=value.match(/^circle\((.*?)\s+at\s+(.*?)\)$/);
 const ellipse=value.match(/^ellipse\((.*?)\s+at\s+(.*?)\)$/);
 if(circle||ellipse){
  const [,size,center]=(circle||ellipse)!;
  const xy=token(center),r=token(size),cx=cssLength(xy[0]||"0",w),cy=cssLength(xy[1]||"0",h);
  const rx=cssLength(r[0]||"0",circle?Math.hypot(w,h)/Math.SQRT2:w),ry=circle?rx:cssLength(r[1]||"0",h);
  if(rx>0&&ry>0){p.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);return p;}
 }
 return null;
}
function cornerPath(style:CSSStyleDeclaration,w:number,h:number){
 const path=new Path2D();
 const names=["TopLeft","TopRight","BottomRight","BottomLeft"] as const;
 const corners=names.map(k=>{
  const [x,y=x]=token(style[`border${k}Radius`]);
  return [Math.max(0,cssLength(x||"0",w)),Math.max(0,cssLength(y||"0",h))];
 });
 const factor=Math.min(1,w/(corners[0][0]+corners[1][0]||1),w/(corners[2][0]+corners[3][0]||1),h/(corners[0][1]+corners[3][1]||1),h/(corners[1][1]+corners[2][1]||1));
 const kinds=style.getPropertyValue("corner-shape").trim().match(/superellipse\([^)]*\)|[^\s]+/g)??[];
 const expanded=[kinds[0]||"round",kinds[1]||kinds[0]||"round",kinds[2]||kinds[0]||"round",kinds[3]||kinds[1]||kinds[0]||"round"];
 if(expanded.every(k=>k==="round")){
  path.roundRect(0,0,w,h,corners.map(([x,y])=>new DOMPoint(x*factor,y*factor)));return path;
 }
 // The same per-corner superellipse profile as the snow surface sampler.
 for(let j=0;j<4;j++){
  const [rx,ry]=corners[j].map(v=>v*factor),kind=expanded[j],steps=Math.max(8,Math.ceil(rx/2));
  for(let n=0;n<=steps;n++){
   const u=(j===0||j===2?n:steps-n)/steps,dx=rx*u,dy=cornerDepth(dx,rx,ry,kind);
   const x=j===0||j===3?dx:w-dx,y=j<2?dy:h-dy;
   if(j===0&&n===0)path.moveTo(x,y);else path.lineTo(x,y);
  }
 }
 path.closePath();return path;
}
export function elementSurface(el:Element,r:DOMRect,style:CSSStyleDeclaration):{path:Path2D;fill:boolean;border:boolean}|null{
 // Actual catalog path, whose coordinates follow the live notch changes.
 // Showcase's <defs> contains two different paths and its flare is a
 // separate transient path. Prefer the living card contour explicitly.
 const outline=el.querySelector<SVGPathElement>(":scope > .rf-showcase-outline > .rf-showcase-card-contour[d]")
  ??el.querySelector<SVGPathElement>(":scope > .rf-surface-outline > path[d], :scope > .contour-card-outline > path[d]");
 if(outline){
  const matrix=outline.getScreenCTM(),d=outline.getAttribute("d");
  if(matrix&&d){const path=new Path2D();path.addPath(new Path2D(d),matrix);return {path,fill:true,border:true};}
 }
 const paint=surfacePaint(style);
 if(!paint.fill&&!paint.border)return null;
 const w=el instanceof HTMLElement?el.offsetWidth||r.width:r.width,h=el instanceof HTMLElement?el.offsetHeight||r.height:r.height;
 const border=style.getPropertyValue("border-shape"),clip=style.clipPath;
 const explicit=clipShape(clip,w,h)||clipShape(border,w,h);
 // Never synthesize a rectangular reflection over a complex clip we cannot
 // represent. A missing reflection is preferable to painting empty pixels.
 if(!explicit&&((clip&&clip!=="none")||(border&&border!=="none")))return null;
 const shape=explicit||cornerPath(style,w,h);
 const path=new Path2D();
 // Build the local affine orientation from the element and ancestors, then
 // anchor its projected bounds to the live viewport rect. This keeps CSS
 // rotations/skews and animated scales aligned instead of stretching an
 // axis-aligned rectangle across rotated cards.
 let m=new DOMMatrix();
 for(let ancestor:Element|null=el;ancestor;ancestor=ancestor.parentElement){
  const t=getComputedStyle(ancestor).transform;
  if(t&&t!=="none"){const a=new DOMMatrix(t);m=new DOMMatrix([a.a,a.b,a.c,a.d,0,0]).multiply(m);}
 }
 const xs=[0,m.a*w,m.c*h,m.a*w+m.c*h],ys=[0,m.b*w,m.d*h,m.b*w+m.d*h];
 const x0=Math.min(...xs),y0=Math.min(...ys);
 const sx=r.width/(Math.max(...xs)-x0||w),sy=r.height/(Math.max(...ys)-y0||h);
 path.addPath(shape,new DOMMatrix([m.a*sx,m.b*sy,m.c*sx,m.d*sy,r.left-x0*sx,r.top-y0*sy]));
 return {path,...paint};
}
