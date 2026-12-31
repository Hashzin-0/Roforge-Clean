import {clamp,smooth} from "./home-forge-mark";
export type HeatRegion={x:number;y:number;width:number;height:number;markX:number;markY:number;markWidth:number;markHeight:number};
/** An advected alpha stencil only. It never generates color or renders fire.
 * The existing homepage WebGL canvas is the sole source visible through it. */
export function createForgeHeatMask(region:HeatRegion,source:Uint8ClampedArray,thresholds:Float32Array,sw:number,sh:number,mobile:boolean){
 const w=mobile?176:300,h=192,n=w*h;
 let a=new Float32Array(n),b=new Float32Array(n);
 const fuel=new Float32Array(n),ignition=new Float32Array(n);
 const sinX=new Float32Array(w),cosX=new Float32Array(w);
 for(let x=0;x<w;x++){sinX[x]=Math.sin(x*.047);cosX[x]=Math.cos(x*.047);}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const px=region.x+(x+.5)/w*region.width,py=region.y+(y+.5)/h*region.height;
  const u=(px-region.markX)/region.markWidth,v=(py-region.markY)/region.markHeight;
  if(u<0||v<0||u>=1||v>=1)continue;
  const i=Math.min(sh-1,Math.floor(v*sh))*sw+Math.min(sw-1,Math.floor(u*sw));
  fuel[y*w+x]=source[i*4+3]/255;ignition[y*w+x]=thresholds[i];
 }
 let previous=0,acc=0,tick=0;
 function step(burn:number){
  const sx=new Float32Array(h),cx=new Float32Array(h),vy=new Float32Array(h),wx=new Float32Array(w);
  for(let y=0;y<h;y++){
   const p=y*.092+tick*.091;
   sx[y]=Math.sin(p)*1.65;cx[y]=Math.cos(p)*1.65;
   vy[y]=3.6+.75*Math.sin(y*.049-tick*.072);
  }
  for(let x=0;x<w;x++)wx[x]=.55*Math.sin(x*.037+tick*.074);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x,dx=sx[y]*cosX[x]+cx[y]*sinX[x];
   const px=x-dx,py=y+vy[y]+wx[x];
   let value=0;
   if(px>=0&&px<w-1&&py>=0&&py<h-1){
    const ix=Math.floor(px),iy=Math.floor(py),fx=px-ix,fy=py-iy,j=iy*w+ix;
    value=((a[j]*(1-fx)+a[j+1]*fx)*(1-fy)+(a[j+w]*(1-fx)+a[j+w+1]*fx)*fy)*.984;
   }
   if(fuel[i]>0){
    const age=burn-ignition[i];
    if(age>=0&&age<.19)value=Math.max(value,fuel[i]*(1-smooth(.05,.19,age)));
   }
   b[i]=value;
  }
  const swap=a;a=b;b=swap;tick++;
 }
 return {width:w,height:h,advance(elapsed:number,burn:number){
  const delta=Math.max(0,Math.min(.085,elapsed-previous));previous=elapsed;acc+=delta;
  while(acc>=1/30){step(burn);acc-=1/30;}
  return a;
 },alpha(value:number){return Math.round(255*smooth(.035,.29,clamp(value)));}};
}
