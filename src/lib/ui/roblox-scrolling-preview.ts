import type { UiNode } from "./schema";
const minimum=(n:number)=>Number.isFinite(n)?Math.max(0,n):0;
const udim2=(node:UiNode,name:string)=>{
  const value=node.properties[name];
  return value&&typeof value==="object"&&value.type==="UDim2"?value:undefined;
};
export function previewCanvasDimensions(node:UiNode,width:number,height:number):{width:number;height:number}{
  const size=udim2(node,"CanvasSize");
  let w=minimum(size?size.x.scale*width+size.x.offset:width);
  let h=minimum(size?size.y.scale*height+size.y.offset:height);
  const auto=node.properties.AutomaticCanvasSize;
  const mode=auto&&typeof auto==="object"&&auto.type==="EnumItem"?auto.value:"None";
  if(mode!=="None"){
    for(const child of node.children){
      const position=udim2(child,"Position"),dimensions=udim2(child,"Size");
      const anchor=child.properties.AnchorPoint;
      const xAnchor=anchor&&typeof anchor==="object"&&anchor.type==="Vector2"?anchor.x:0;
      const yAnchor=anchor&&typeof anchor==="object"&&anchor.type==="Vector2"?anchor.y:0;
      const x=position?position.x.scale*width+position.x.offset:0;
      const y=position?position.y.scale*height+position.y.offset:0;
      const cw=dimensions?dimensions.x.scale*width+dimensions.x.offset:0;
      const ch=dimensions?dimensions.y.scale*height+dimensions.y.offset:0;
      if(mode==="X"||mode==="XY")w=Math.max(w,x+cw*(1-xAnchor));
      if(mode==="Y"||mode==="XY")h=Math.max(h,y+ch*(1-yAnchor));
    }
  }
  return {width:Math.min(32768,Math.max(width,w)),height:Math.min(32768,Math.max(height,h))};
}
export function previewScrollAxes(node:UiNode):{x:boolean;y:boolean}{
  if(node.properties.ScrollingEnabled===false)return{x:false,y:false};
  const direction=node.properties.ScrollingDirection;
  const axis=direction&&typeof direction==="object"&&direction.type==="EnumItem"?direction.value:"XY";
  return{x:axis==="X"||axis==="XY",y:axis==="Y"||axis==="XY"};
}
