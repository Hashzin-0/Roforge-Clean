export type Point={x:number;y:number};
export type Bounds={left:number;top:number;width:number;height:number};
export type ControlSize={width:number;height:number};
export const DRAG_THRESHOLD=5;

export function clampViradaPosition(point:Point,bounds:Bounds,size:ControlSize,padding=8):Point{
  const xMin=bounds.left+Math.min(padding,Math.max(0,(bounds.width-size.width)/2));
  const yMin=bounds.top+Math.min(padding,Math.max(0,(bounds.height-size.height)/2));
  const xMax=Math.max(xMin,bounds.left+bounds.width-size.width-padding);
  const yMax=Math.max(yMin,bounds.top+bounds.height-size.height-padding);
  return {x:Math.min(xMax,Math.max(xMin,point.x)),y:Math.min(yMax,Math.max(yMin,point.y))};
}
export function initialViradaPosition(bounds:Bounds,size:ControlSize):Point{
  return clampViradaPosition({x:bounds.left+16,y:bounds.top+bounds.height-size.height-18},bounds,size);
}
export function viradaDragPoint(origin:Point,start:Point,current:Point,bounds:Bounds,size:ControlSize):Point|null{
  const dx=current.x-start.x,dy=current.y-start.y;
  if(Math.hypot(dx,dy)<DRAG_THRESHOLD)return null;
  return clampViradaPosition({x:origin.x+dx,y:origin.y+dy},bounds,size);
}

