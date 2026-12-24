import { describe, expect, it } from "vitest";
import { createDefaultDocument } from "./editor-document";
import { applyApiOperations } from "./api-operations";
import { UiDocumentSchema } from "./schema";
import { buildVectorPath } from "./vector-geometry";
import { combineVectorShapes } from "./vector-boolean";
import type { VectorShape } from "./schema";
const shape = (points: [number,number][]): VectorShape => ({
  kind:"polygon", closed:true, fill:"#ffffff", stroke:"#000000", strokeWidth:0,
  points:points.map(([x,y])=>({x,y}))
});
const square = (x:number,y:number,w:number,h:number) =>
  shape([[x,y],[x+w,y],[x+w,y+h],[x,y+h]]);
const nodes = () => applyApiOperations(createDefaultDocument(),[
  {op:"addNode", parentId:"screen-root", id:"shape1",className:"ImageLabel"},
  {op:"addNode", parentId:"screen-root", id:"shape2",className:"ImageLabel"},
  {op:"setVectorShape",nodeId:"shape1",vectorShape:square(.1,.1,.6,.6)},
  {op:"setVectorShape",nodeId:"shape2",vectorShape:square(.3,.3,.6,.6)}
], "2d");
describe("non-destructive graphic boolean vector editing",()=>{
  it("compiles union to editable vector and keeps originals hidden",()=>{
    const doc=applyApiOperations(nodes(),[{op:"booleanVector",nodeId:"shape1",sourceId:"shape2",resultId:"union-result",mode:"union"}],"2d");
    expect(doc.root.children).toHaveLength(3);
    expect(doc.root.children[0].properties.Visible).toBe(false);
    expect(doc.root.children[2].editorData?.vectorShape?.points.length).toBeGreaterThan(3);
    expect(UiDocumentSchema.safeParse(doc).success).toBe(true);
  });
  it("preserves multiple contours in even-odd path",()=>{
    const result=combineVectorShapes(square(.1,.1,.8,.8),square(.3,.3,.4,.4),"subtract");
    expect(result.contours?.length).toBeGreaterThan(0);
    expect(buildVectorPath(result).match(/ M /g)?.length).toBeGreaterThan(0);
    const doc = nodes();
    expect(UiDocumentSchema.safeParse({...doc,root:{...doc.root,children:[{
      ...doc.root.children[0],editorData:{vectorShape:result}
    }]}}).success).toBe(true);
  });
  it("keeps separated islands instead of dropping regions",()=>{
    const result=combineVectorShapes(square(.1,.1,.2,.2),square(.7,.7,.2,.2),"union");
    expect(result.contours?.length).toBe(1);
  });
  it("preserves strict schema and rejects duplicate IDs",()=>{
    expect(()=>applyApiOperations(nodes(),[{op:"booleanVector",nodeId:"shape1",sourceId:"shape2",resultId:"shape1",mode:"exclude"}],"2d")).toThrow();
  });
});
