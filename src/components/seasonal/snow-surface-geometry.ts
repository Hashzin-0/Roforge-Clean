/** Geometry is measured in CSS pixels, not device pixels. The renderer scales
 * once at the canvas boundary. CSS bevels, per-corner superellipses and SVG
 * outlines all share the same top-surface sampler used for collision. */
export type SnowXY={x:number;y:number};
export type SnowRect={left:number;top:number;width:number;height:number};
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
export function cssLength(v:string,size:number):number{
 const s=v.trim();
 if(s.startsWith("calc(")){
  const terms=s.slice(5,-1).match(/[+-]?\s*[\d.]+(?:px|%)/g)??[];
  return terms.reduce((sum,t)=>sum+cssLength(t.replace(/\s+/g,""),size),0);
 }
 return s.endsWith("%")?(parseFloat(s)||0)*size/100:parseFloat(s)||0;
}
function cornerPower(kind:string):number{
 const k=kind.trim().toLowerCase();
 if(k==="bevel")return 1;
 if(k==="round")return 2;
 if(k==="squircle")return 4;
 if(k==="scoop")return -2;
 if(k==="notch"||k==="square")return Infinity;
 const m=k.match(/superellipse\(\s*([-\d.]+)\s*\)/);
 return m?Math.pow(2,Number(m[1])):2;
}
/** The upper intersection of a CSS corner, including concave scoop corners. */
export function cornerDepth(distance:number,rx:number,ry:number,kind:string):number{
 if(rx<=0||ry<=0||distance>=rx)return 0;
 const u=clamp(distance/rx,0,1),p=cornerPower(kind);
 if(p===Infinity)return ry;
 if(p===1)return ry*(1-u);
 if(p<0){
  const n=-p;return ry*Math.pow(Math.max(0,1-Math.pow(u,n)),1/n);
 }
 return ry*(1-Math.pow(Math.max(0,1-Math.pow(1-u,p)),1/p));
}
export function cssTop(rect:SnowRect,style:CSSStyleDeclaration,x:number):number{
 const radius=(name:string)=>{
  const v=style.getPropertyValue(name).trim().split(/\s+/);
  return [clamp(cssLength(v[0]||"0",rect.width),0,rect.width/2),
   clamp(cssLength(v[1]||v[0]||"0",rect.height),0,rect.height/2)] as const;
 };
 const [lx,ly]=radius("border-top-left-radius"),[rx,ry]=radius("border-top-right-radius");
 const shapes=style.getPropertyValue("corner-shape").trim().match(/superellipse\([^)]*\)|[^\s]+/g)??[];
 const left=style.getPropertyValue("corner-top-left-shape").trim()||shapes[0]||"round";
 const right=style.getPropertyValue("corner-top-right-shape").trim()||shapes[1]||shapes[0]||"round";
 return rect.top+Math.max(cornerDepth(x-rect.left,lx,ly,left),cornerDepth(rect.left+rect.width-x,rx,ry,right));
}
/** Rasterize a continuous outline's upper envelope in O(points + samples).
 * Large discontinuities are SVG subpath moves, never a snow bridge. */
export function topEnvelope(points:readonly SnowXY[],left:number,step:number,count:number,maxJump=Infinity):Float32Array{
 const out=new Float32Array(count);out.fill(NaN);
 const put=(i:number,y:number)=>{if(i>=0&&i<count&&Number.isFinite(y)&&(!Number.isFinite(out[i])||y<out[i]))out[i]=y;};
 for(let j=1;j<points.length;j++){
  const a=points[j-1],b=points[j],dx=b.x-a.x,dy=b.y-a.y;
  if(Math.hypot(dx,dy)>maxJump)continue;
  if(Math.abs(dx)<.00001){put(Math.round((a.x-left)/step),Math.min(a.y,b.y));continue;}
  const from=Math.max(0,Math.ceil((Math.min(a.x,b.x)-left)/step)),to=Math.min(count-1,Math.floor((Math.max(a.x,b.x)-left)/step));
  for(let i=from;i<=to;i++){const x=left+i*step;put(i,a.y+(x-a.x)*dy/dx);}
 }
 return out;
}
/** The catalog's live outline uses absolute M/L/Q/Z commands. Flatten
 * those numerically rather than calling getPointAtLength hundreds of times
 * for every frame of a moving notch. Other SVGs use the native fallback. */
export function flattenOutline(d:string,spacing=2.5):SnowXY[]|null{
 const tokens=d.match(/[a-zA-Z]|[-+]?(?:\d*\.)?\d+(?:e[-+]?\d+)?/gi);
 if(!tokens?.length)return null;
 let i=0,command="",x=0,y=0,startX=0,startY=0;
 const points:SnowXY[]=[];
 const num=()=>{const t=tokens[i++];return t===undefined||/^[a-z]$/i.test(t)?NaN:Number(t);};
 const line=(a:number,b:number)=>{
  const ox=x,oy=y,n=Math.max(1,Math.ceil(Math.hypot(a-x,b-y)/spacing));
  if(n>6000||points.length+n>12000)return false;
  for(let j=1;j<=n;j++)points.push({x:ox+(a-ox)*j/n,y:oy+(b-oy)*j/n});
  x=a;y=b;return true;
 };
 while(i<tokens.length){
  if(/^[a-z]$/i.test(tokens[i]))command=tokens[i++];
  if(!["M","L","H","V","Q","C","Z"].includes(command))return null;
  if(command==="Z"){if(!line(startX,startY))return null;command="";continue;}
  if(command==="M"){
   const a=num(),b=num();if(!Number.isFinite(a+b))return null;
   if(points.length)points.push({x:NaN,y:NaN});
   x=startX=a;y=startY=b;points.push({x,y});command="L";continue;
  }
  if(command==="L"||command==="H"||command==="V"){
   const a=command==="V"?x:num(),b=command==="H"?y:num();
   if(!Number.isFinite(a+b)||!line(a,b))return null;continue;
  }
  const ox=x,oy=y,cx=num(),cy=num(),dx=num(),dy=num();
  const ex=command==="C"?num():dx,ey=command==="C"?num():dy;
  if(!Number.isFinite(cx+cy+dx+dy+ex+ey))return null;
  const length=Math.hypot(cx-ox,cy-oy)+Math.hypot(dx-cx,dy-cy)+(command==="C"?Math.hypot(ex-dx,ey-dy):0);
  const n=Math.max(2,Math.ceil(length/spacing));if(n>6000||points.length+n>12000)return null;
  for(let j=1;j<=n;j++){const t=j/n,u=1-t;
   points.push(command==="Q"?{x:u*u*ox+2*u*t*cx+t*t*dx,y:u*u*oy+2*u*t*cy+t*t*dy}:
    {x:u*u*u*ox+3*u*u*t*cx+3*u*t*t*dx+t*t*t*ex,y:u*u*u*oy+3*u*u*t*cy+3*u*t*t*dy+t*t*t*ey});
  }
  x=ex;y=ey;
 }
 return points.length>1?points:null;
}
const svgPoints=new WeakMap<SVGGeometryElement,{d:string;points:SnowXY[];interval:number}>();
export function svgOutline(path:SVGGeometryElement):{d:string;points:SnowXY[];interval:number}|null{
 const d=path.getAttribute("d")??"",cached=svgPoints.get(path);if(cached?.d===d)return cached;
 try{
  const flat=flattenOutline(d);
  if(flat){const value={d,points:flat,interval:2.5};svgPoints.set(path,value);return value;}
  const length=path.getTotalLength();if(!length)return null;
  const count=Math.min(3200,Math.max(64,Math.ceil(length*2))),points:SnowXY[]=[];
  for(let i=0;i<=count;i++){const p=path.getPointAtLength(length*i/count);points.push({x:p.x,y:p.y});}
  const value={d,points,interval:length/count};svgPoints.set(path,value);return value;
 }catch{return null;}
}
export function projectOutline(path:SVGGeometryElement,outline:NonNullable<ReturnType<typeof svgOutline>>):{points:SnowXY[];jump:number;signature:string}|null{
 const m=path.getScreenCTM();if(!m)return null;
 const {a,b,c,d,e,f}=m;
 const points=outline.points.map(p=>({x:a*p.x+c*p.y+e,y:b*p.x+d*p.y+f}));
 const scale=Math.max(Math.hypot(a,b),Math.hypot(c,d));
 return {points,jump:Math.max(2,outline.interval*scale*3.5),signature:[a,b,c,d,e,f].join(",")};
}
export function contentMotion(dx:number,dy:number,scrollDx:number,scrollDy:number,viewportFixed:boolean){
 return {x:dx+(viewportFixed?0:scrollDx),y:dy+(viewportFixed?0:scrollDy)};
}
export function viewportFixed(el:Element):boolean{
 for(let e:Element|null=el;e&&e!==document.documentElement;e=e.parentElement){
  const p=getComputedStyle(e).position;if(p==="fixed"||p==="sticky")return true;
 }
 return false;
}
