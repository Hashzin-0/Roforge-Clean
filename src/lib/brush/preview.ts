import { drawChain } from "./chain";
import { drawLightningPath, drawPaintLine, drawPatternFill } from "./composition";
import { DEFAULT_BRUSH, type BrushPoint } from "./engine";
import { BRUSH_BEHAVIOR, type BuiltinBrushId } from "./presets";
import { renderBuiltin } from "./render";
import { drawTrim } from "./trim";

/** Show the same construction as the drawing surface, rather than a decorative substitute. */
export function drawBrushPreview(ctx:CanvasRenderingContext2D,preset:BuiltinBrushId,variant:number,color:string,width=48,height=48){
  const cfg={...DEFAULT_BRUSH,preset,color,size:19,opacity:1,pressure:true};
  const points:BrushPoint[]=Array.from({length:25},(_,i)=>{
    const t=i/24;return {x:6+t*36,y:31-t*14+Math.sin(t*Math.PI*2)*5,pressure:.35+.65*Math.sin(t*Math.PI)};
  });
  ctx.save();ctx.scale(width/48,height/48);
  try {
    switch(BRUSH_BEHAVIOR[preset]){
      case "chain":drawChain(ctx,points,15,variant,color,1);break;
      case "trim":
        if(preset==="rope"||preset==="stitch"||preset==="ribbon"||preset==="lace"||preset==="circuit")drawTrim(ctx,preset,points,11,variant,color,1);
        break;
      case "line":drawPaintLine(ctx,points,cfg,variant);break;
      case "lightning":drawLightningPath(ctx,points,{...cfg,size:14},variant);break;
      case "fill":drawPatternFill(ctx,{x:5,y:6,pressure:1},{x:43,y:42,pressure:1},cfg,variant,48,48);break;
      default:ctx.translate(24,24);ctx.scale(23,23);renderBuiltin(ctx,preset,variant,color);
    }
  } finally {ctx.restore();}
}
