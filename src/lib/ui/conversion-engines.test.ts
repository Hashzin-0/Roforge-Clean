import {describe,it,expect} from "vitest";
import {createDefaultDocument,createNodeForClass} from "./editor-document";
import {DEFAULT_SPATIAL3D} from "./editor3d";
import {convertDimensional,transferStyle,transferMotion,UiConversionError} from "./conversion-engines";
import type {UiDocument} from "./schema";
const pos={type:"UDim2" as const,x:{scale:0.2,offset:120},y:{scale:0.3,offset:80}};
const rgb=(r:number,g:number,b:number)=>({type:"Color3" as const,r,g,b});
function create(id="label"):UiDocument{
 const d=createDefaultDocument(),label=createNodeForClass("TextLabel",id);
 label.name="Heading";label.properties.Position=pos;label.properties.Text="Keep this text";
 label.properties.BackgroundColor3=rgb(0.3,0.4,0.5);d.root.children=[label];
 return d;
}
describe("2D ↔ 3D conversion",()=>{
 it("preserves relative positions, IDs, motion and restores absolute offsets",()=>{
  const src=create();src.motion=[{nodeId:"label",trigger:"Auto",property:"Rotation",value:10,duration:1}];
  const out=convertDimensional({document:src,target:"3d"}).data;
  expect(out.spatial3d).toMatchObject({...DEFAULT_SPATIAL3D,position:{x:0,y:0,z:0}});
  expect(out.spatial3d?.orientation).toBe("front");
  expect(out.root.children[0].properties.Position).toEqual({type:"UDim2",x:{scale:0.2,offset:60},y:{scale:0.3,offset:40}});
  expect(out.motion).toEqual(src.motion);expect(src.spatial3d).toBeUndefined();
  const back=convertDimensional({document:out,target:"2d"}).data;
  expect(back.root.children[0].properties.Position).toEqual(pos);
  expect(back.motion).toEqual(src.motion);
 });
 it("blocks implicit loss of multiple Parts",()=>{
  const d=create();d.spatial3d=structuredClone(DEFAULT_SPATIAL3D);
  d.spatialParts=[{id:"extra",name:"Relief",face:"Front",position:{x:0,y:0,z:0},rotation:{x:0,y:0,z:0},
    size:{x:6,y:3,z:1},pixelsPerStud:80,anchored:true,canCollide:false,transparency:0,
    alwaysOnTop:false,lightInfluence:0,color:"#ffffff",label:"extra",nodes:[createNodeForClass("Frame","shape")]}];
  expect(()=>convertDimensional({document:d,target:"2d"})).toThrow(UiConversionError);
  const out=convertDimensional({document:d,target:"2d",flattenParts:true});
  expect(out.data.root.children.some(n=>n.id==="shape")).toBe(true);
  expect(out.meta.warnings.length).toBeGreaterThan(0);
 });
});
describe("style transfer",()=>{
 it("applies colors and decorators without altering layout or animation",()=>{
  const source=create("source");source.root.children[0].properties.BackgroundColor3=rgb(1,0,0);
  source.root.children[0].children=[createNodeForClass("UICorner","source-corner")];
  const destination=create("target");destination.motion=[{nodeId:"target",trigger:"Auto",property:"Rotation",value:20,duration:1}];
  const before=structuredClone(destination);
  const out=transferStyle({source,destination,mapping:{source:"target"}}).data;
  expect(out.root.children[0].properties.BackgroundColor3).toEqual(rgb(1,0,0));
  expect(out.root.children[0].properties.Position).toEqual(before.root.children[0].properties.Position);
  expect(out.root.children[0].properties.Text).toBe("Keep this text");
  expect(out.motion).toEqual(before.motion);
  expect(out.root.children[0].children.find(n=>n.className==="UICorner")).toBeDefined();
  expect(destination).toEqual(before);
 });
 it("rejects dangling references",()=>{
  expect(()=>transferStyle({source:create("a"),destination:create("b"),mapping:{unknown:"b"}})).toThrow();
 });
});
describe("motion transfer",()=>{
 it("copies only matched animation while retaining layout and unrelated animation",()=>{
  const source=create("from"),destination=create("to");
  source.motion=[{nodeId:"from",trigger:"Activated",property:"Rotation",value:30,duration:0.5}];
  destination.root.children.push(createNodeForClass("TextLabel","footer"));
  destination.motion=[{nodeId:"to",trigger:"Auto",property:"Rotation",value:5,duration:1},
    {nodeId:"footer",trigger:"Auto",property:"Rotation",value:6,duration:2}];
  const before=structuredClone(destination);
  const out=transferMotion({source,destination,mapping:{from:"to"}}).data;
  expect(out.motion?.find(a=>a.nodeId==="to")?.value).toBe(30);
  expect(out.motion?.find(a=>a.nodeId==="footer")?.value).toBe(6);
  expect(out.root).toEqual(before.root);expect(destination).toEqual(before);
 });
 it("rejects incompatible motion target",()=>{
  const source=create("source"),destination=create("destination");
  source.motion=[{nodeId:"source",trigger:"Auto",property:"TextTransparency",value:0.5,duration:0.3}];
  destination.root.children=[createNodeForClass("Frame","frame")];
  expect(()=>transferMotion({source,destination,mapping:{source:"frame"}})).toThrow();
 });
});

describe("normal, advanced and hybrid conversions",()=>{
  function pair(){
    const doc=create("banner");
    doc.root.children.push(createNodeForClass("TextLabel","footer"));
    doc.motion=[{nodeId:"banner",trigger:"Auto",property:"Rotation",value:45,duration:0.7}];
    return doc;
  }
  it("converts a selected banner to a world 3D layer without moving other elements",()=>{
    const src=pair(),other=structuredClone(src.root.children[1]);
    const hybrid=convertDimensional({document:src,target:"3d",mode:"hybrid",nodeIds:["banner"]}).data;
    expect(hybrid.spatialMode).toBe("hybrid");
    expect(hybrid.spatial3d).toBeUndefined();
    expect(hybrid.spatialParts).toHaveLength(1);
    expect(hybrid.spatialParts?.[0].nodes[0].id).toBe("banner");
    expect(hybrid.spatialParts?.[0].orientation).toBe("front");
    expect(hybrid.root.children).toEqual([other]);
    expect(hybrid.motion).toEqual(src.motion);
    const reverted=convertDimensional({document:hybrid,target:"2d"}).data;
    expect(reverted.spatialMode).toBeUndefined();
    expect(reverted.root.children).toEqual(src.root.children);
    expect(reverted.motion).toEqual(src.motion);
  });
  it("creates independent advanced layers, restores original hierarchy and downgrades to one panel",()=>{
    const src=pair();
    const advanced=convertDimensional({document:src,target:"3d",mode:"advanced"}).data;
    expect(advanced.spatialMode).toBe("advanced");
    expect(advanced.spatial3d).toBeDefined();
    expect(advanced.spatialParts).toHaveLength(2);
    expect(advanced.root.children).toHaveLength(0);
    const normal=convertDimensional({document:advanced,target:"3d",mode:"normal"}).data;
    expect(normal.spatialMode).toBe("normal");
    expect(normal.spatialParts).toBeUndefined();
    expect(normal.root.children.map(node=>node.id)).toEqual(["banner","footer"]);
    const back=convertDimensional({document:advanced,target:"2d"}).data;
    expect(back.root.children).toEqual(src.root.children);
    expect(back.motion).toEqual(src.motion);
  });
  it("can return just one child of a normal 3D panel to a 2D overlay",()=>{
    const src=pair();
    const normal=convertDimensional({document:src,target:"3d"}).data;
    const partial=convertDimensional({document:normal,target:"2d",nodeIds:["banner"]}).data;
    expect(partial.spatialMode).toBe("hybrid");
    expect(partial.root.children.map(n=>n.id)).toEqual(["banner"]);
    expect(partial.spatialParts?.flatMap(p=>p.nodes.map(n=>n.id))).toContain("footer");
    expect(partial.motion).toEqual(src.motion);
    expect(partial.spatialParts?.[0].sourceLayout).toBeUndefined();
    // Manually authored/independently preserved Parts cannot be silently flattened.
    expect(()=>convertDimensional({document:partial,target:"2d"})).toThrow(UiConversionError);
  });
  it("converts all modes into each other without adding camera-follow behavior",()=>{
    const src=pair();
    const advanced=convertDimensional({document:src,target:"3d",mode:"advanced"}).data;
    const hybrid=convertDimensional({document:advanced,target:"3d",mode:"hybrid"}).data;
    expect(hybrid.spatialMode).toBe("hybrid");
    expect(hybrid.spatialParts).toHaveLength(2);
    const normal=convertDimensional({document:hybrid,target:"3d",mode:"normal"}).data;
    expect(normal.spatialMode).toBe("normal");
    expect(normal.spatialParts).toBeUndefined();
    expect(normal.spatial3d?.orientation).toBe("front");
    expect(normal.gameplayCamera).toBeUndefined();
  });
  it("does not convert missing nodes and does not mutate the input on error",()=>{
    const src=pair(),before=structuredClone(src);
    expect(()=>convertDimensional({document:src,target:"3d",mode:"hybrid",nodeIds:["ghost"]})).toThrow();
    expect(src).toEqual(before);
  });
});


describe("HUD placement preservation",()=>{
  it("defaults new 3D conversions to HUD but allows world placement explicitly",()=>{
    const src=create();
    const hud=convertDimensional({document:src,target:"3d",mode:"normal"}).data;
    expect(hud.spatialTarget).toBe("hud");
    expect(hud.hudDistance).toBe(10);
    expect(hud.spatial3d?.position.y).toBe(0);
    const world=convertDimensional({document:src,target:"3d",mode:"normal",placement:"world"}).data;
    expect(world.spatialTarget).toBe("world");
    expect(world.spatial3d?.position.y).toBe(DEFAULT_SPATIAL3D.position.y);
    const reverted=convertDimensional({document:hud,target:"2d"}).data;
    expect(reverted.spatialTarget).toBeUndefined();
    expect(reverted.hudDistance).toBeUndefined();
  });
  it("preserves independently rotatable surfaces and rejects invalid HUD distance",()=>{
    const converted=convertDimensional({document:create(),target:"3d",mode:"advanced",
      placement:"hud",hudDistance:16,orientation:"perspective"}).data;
    expect(converted.hudDistance).toBe(16);
    expect(converted.spatial3d?.rotation.y).toBe(12);
    expect(converted.spatialParts?.[0].orientation).toBe("perspective");
    expect(()=>convertDimensional({document:create(),target:"3d",hudDistance:120})).toThrow();
  });
});
