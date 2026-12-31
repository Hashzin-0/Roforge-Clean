type Rectangle={left:number;top:number;right:number;bottom:number;width:number;height:number};
type Bounds=Pick<Rectangle,"left"|"top"|"right"|"bottom">;
/** Clip the slot against the viewport and its horizontal scroll port. */
export function catalogSlotIntersects(slot:Rectangle,screen:Bounds,rail?:Bounds){
 return slot.width>0&&slot.height>0&&slot.left<Math.min(screen.right,rail?.right??Infinity)&&
  slot.right>Math.max(screen.left,rail?.left??-Infinity)&&
  slot.top<Math.min(screen.bottom,rail?.bottom??Infinity)&&
  slot.bottom>Math.max(screen.top,rail?.top??-Infinity);
}
