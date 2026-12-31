/** A viewport mask moves with the document during native scrolling. Fixed
 * surfaces stay in place; sticky surfaces need a fresh measurement. */
export type MaskAttachment="document"|"fixed"|"sticky";
export function translateOcclusion<T extends {x:number;y:number;attachment?:MaskAttachment}>(
 boxes:readonly T[],dx:number,dy:number
):T[]{
 return boxes.filter(b=>b.attachment!=="sticky")
  .map(b=>b.attachment==="fixed"?b:{...b,x:b.x-dx,y:b.y-dy});
}
