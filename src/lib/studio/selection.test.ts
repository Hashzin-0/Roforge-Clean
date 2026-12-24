import { describe, expect, it } from "vitest";
import {
  StudioSelectionReportSchema,StudioSelectSchema,StudioEditSelectionSchema,
  StudioSelectedPropertySchema
} from "./protocol";

const document="22222222-2222-4222-8222-222222222222";
const revision="33333333-3333-4333-8333-333333333333";

describe("Roforge Studio native selection contracts",()=>{
  it("accepts native external selections without managed IDs or paths to scripts",()=>{
    expect(StudioSelectionReportSchema.parse({
      action:"selection",revision,objects:[{name:"ManualPart",className:"Part",path:"Workspace.ManualPart",managed:false}],truncated:false
    }).objects[0].managed).toBe(false);
  });
  it("rejects oversized snapshots and unexpected fields",()=>{
    const entry={name:"Frame",className:"Frame",path:"StarterGui.Frame",managed:true,documentId:document,nodeId:"frame"};
    expect(StudioSelectionReportSchema.safeParse({
      action:"selection",revision,objects:Array.from({length:51},()=>entry),truncated:false
    }).success).toBe(false);
    expect(StudioSelectionReportSchema.safeParse({action:"selection",revision,objects:[{...entry,scriptSource:"bad"}],truncated:false}).success).toBe(false);
  });
  it("targets only managed Roforge instances for remote selection",()=>{
    expect(StudioSelectSchema.safeParse({targets:[{documentId:document,nodeId:"frame"}]}).success).toBe(true);
    expect(StudioSelectSchema.safeParse({targets:[{nodeId:"frame"}]}).success).toBe(false);
    expect(StudioSelectSchema.safeParse({targets:[]}).success).toBe(false);
    expect(StudioSelectSchema.safeParse({targets:Array.from({length:51},()=>({documentId:document,nodeId:"a"}))}).success).toBe(false);
  });
  it("requires exact revision and excludes dangerous property writes",()=>{
    expect(StudioEditSelectionSchema.safeParse({
      revision,changes:[{property:"Transparency",value:0.75}]
    }).success).toBe(true);
    for(const property of ["Source","Parent","Archivable","Destroy","Script","Require"]){
      expect(StudioSelectedPropertySchema.safeParse(property).success).toBe(false);
    }
    expect(StudioEditSelectionSchema.safeParse({changes:[{property:"Transparency",value:0.75}]}).success).toBe(false);
    expect(StudioEditSelectionSchema.safeParse({
      revision,changes:Array.from({length:21},()=>({property:"Transparency",value:0.1}))
    }).success).toBe(false);
    expect(StudioEditSelectionSchema.safeParse({
      revision,changes:[{property:"Position",value:{type:"Vector3",x:12,y:5,z:0}}]
    }).success).toBe(true);
    expect(StudioEditSelectionSchema.safeParse({
      revision,changes:[{property:"Position",value:{type:"Vector3",x:Infinity,y:5,z:0}}]
    }).success).toBe(false);
  });
});
