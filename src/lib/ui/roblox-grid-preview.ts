/** Deterministic pixel placement for native UIGridLayout cells. */
export type GridUDim = {scale:number;offset:number};
export type GridUDim2 = {x:GridUDim;y:GridUDim};
export type GridRect = {left:number;top:number;width:number;height:number};
export type PreviewGridLayout = {
  width:number;height:number;
  cellSize:GridUDim2;cellPadding:GridUDim2;
  fillDirection:"Horizontal"|"Vertical";
  startCorner:"TopLeft"|"TopRight"|"BottomLeft"|"BottomRight";
  maxCells:number;
};
const pixel=(part:GridUDim,size:number)=>Math.max(0,part.scale*size+part.offset);
export function previewGridCells(input:PreviewGridLayout,count:number):GridRect[]{
  const cw=Math.max(1,pixel(input.cellSize.x,input.width));
  const ch=Math.max(1,pixel(input.cellSize.y,input.height));
  const px=pixel(input.cellPadding.x,input.width);
  const py=pixel(input.cellPadding.y,input.height);
  const columns=Math.max(1,Math.floor((input.width+px)/(cw+px)));
  const rows=Math.max(1,Math.floor((input.height+py)/(ch+py)));
  const max=Math.min(1000,Math.max(0,Math.floor(input.maxCells)));
  const horizontal=input.fillDirection==="Horizontal";
  const major=Math.max(1,max>0?Math.min(max,horizontal?columns:rows):horizontal?columns:rows);
  const fromRight=input.startCorner.endsWith("Right");
  const fromBottom=input.startCorner.startsWith("Bottom");
  const result:GridRect[]=[];
  for(let index=0;index<Math.min(250,count);index++){
    const col=horizontal?index%major:Math.floor(index/major);
    const row=horizontal?Math.floor(index/major):index%major;
    result.push({
      left:fromRight?input.width-cw-col*(cw+px):col*(cw+px),
      top:fromBottom?input.height-ch-row*(ch+py):row*(ch+py),
      width:cw,height:ch
    });
  }
  return result;
}
