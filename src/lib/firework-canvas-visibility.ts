/** Conservative logical-pixel bounds for a canvas with an axis-aligned
 * transform. Only skip primitives whose complete raster support is outside
 * the backing store. Keep drawing under a rotated/skewed transform or a
 * nonlocal filter/shadow, and in non-browser test contexts. */
export type FireworkVisibility=(left:number,top:number,right:number,bottom:number,margin?:number)=>boolean;
const all:FireworkVisibility=()=>true;
export function fireworkVisibility(ctx:CanvasRenderingContext2D):FireworkVisibility{
 if(!ctx.canvas||typeof ctx.getTransform!=="function")return all;
 if((ctx.filter&&ctx.filter!=="none")||ctx.shadowBlur||ctx.shadowOffsetX||ctx.shadowOffsetY)return all;
 const {a,b,c,d,e,f}=ctx.getTransform();
 if(b!==0||c!==0||a<=0||d<=0)return all;
 // Allow two device pixels for antialiasing at the backing-store boundary.
 const l=(-e-2)/a,t=(-f-2)/d,r=(ctx.canvas.width-e+2)/a,bt=(ctx.canvas.height-f+2)/d;
 return (left,top,right,bottom,m=0)=>right+m>=l&&left-m<=r&&bottom+m>=t&&top-m<=bt;
}
