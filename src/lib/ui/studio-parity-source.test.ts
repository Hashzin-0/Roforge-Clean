import {describe,it,expect} from "vitest";
import {studioParityConfig,studioParityPluginSource} from "./studio-parity-source";
import {createNodeForClass,createDefaultDocument,addChild} from "./editor-document";
import {exportRbxmx} from "./rbxmx-export";
describe("Roblox Studio native property audit",()=>{
  it("embeds real typed property expectations for the exact exported hierarchy",()=>{
    const frame=createNodeForClass("Frame","panel-a");
    frame.name="My Frame";
    frame.properties.Size={type:"UDim2",x:{scale:0.5,offset:4},y:{scale:0.25,offset:8}};
    frame.properties.BackgroundTransparency=0.3;
    const child=createNodeForClass("ImageLabel","image-a");
    child.properties.SliceCenter={type:"Rect",min:{x:5,y:10},max:{x:32,y:64}};
    frame.children.push(child);
    const doc=addChild(createDefaultDocument(),"screen-root",frame);
    const config=studioParityConfig(doc.root);
    expect(config).toContain('id = "panel-a", parentId = "screen-root"');
    expect(config).toContain('["Size"] = UDim2.new(0.5, 4, 0.25, 8)');
    expect(config).toContain('["SliceCenter"] = Rect.new(5, 10, 32, 64)');
    expect(config).toContain('["BackgroundTransparency"] = 0.3');
    const result=exportRbxmx(doc,"static");
    expect(result.files.some(file=>file.path==="StudioPlugin/RoforgeParityAudit.plugin")).toBe(true);
    expect(result.files.some(file=>file.path.endsWith("/StudioParityConfig"))).toBe(true);
    expect(result.xml).toContain("StudioParityConfig");
    expect(result.xml).toContain("Audit Native UI");
    expect(result.files.find(file=>file.path==="StudioPlugin/RoforgeParityAudit.plugin")?.source).toContain("button.Click:Connect(audit)");
  });
  it("does not install a Studio plugin in scripted-only exports",()=>{
    const result=exportRbxmx(createDefaultDocument(),"scripted");
    expect(result.files.find(file=>file.path.startsWith("StudioPlugin/"))).toBeUndefined();
    expect(result.files.find(file=>file.path.endsWith("/StudioParityConfig"))).toBeUndefined();
  });
  it("skips modifiers baked into a vector asset so an audit cannot falsely fail",()=>{
    const vector=createNodeForClass("ImageLabel","shape");
    vector.editorData={vectorShape:{kind:"polygon",points:[{x:0,y:0},{x:1,y:0},{x:1,y:1}],fill:"#ffffff",stroke:"#000000",strokeWidth:1}};
    vector.children.push(createNodeForClass("UICorner","baked-corner"));
    const config=studioParityConfig(addChild(createDefaultDocument(),"screen-root",vector).root);
    expect(config).toContain('id = "shape"');
    expect(config).not.toContain('id = "baked-corner"');
    expect(studioParityPluginSource).toContain("if not plugin then return end");
    expect(studioParityPluginSource).not.toContain("HttpService");
  });
});
