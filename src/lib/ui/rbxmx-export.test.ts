import { describe, expect, it } from "vitest";
import { createDefaultDocument, createNodeForClass, addChild } from "./editor-document";
import { UiDocumentSchema } from "./schema";
import { exportRbxmx } from "./rbxmx-export";
import { convertDimensional } from "./conversion-engines";

function sampleDocument() {
  let doc = createDefaultDocument();
  doc = addChild(doc, doc.root.id, {
    ...createNodeForClass("Frame", "frame-1"),
    name: "Painel <principal> & mais",
    children: [{
      ...createNodeForClass("TextButton", "button-1"),
      name: "Comprar & voltar",
      properties: {
        Text: 'Abrir "interface" & voltar',
        Size: { type: "UDim2", x: { scale: 0.5, offset: 8 }, y: { scale: 0.3, offset: 6 } }
      },
      children: []
    }]
  });
  doc.motion = [{
    nodeId: "button-1", trigger: "Activated", property: "BackgroundTransparency",
    value: 0.4, duration: 0.2, soundId: "123456789", volume: 0.6
  }];
  return doc;
}
describe("RBXMX export", () => {
  it("keeps user IDs on original children when an effect image is injected before them", () => {
    const doc = sampleDocument();
    const frame = doc.root.children[0];
    frame.editorData = { graphicAppearance: {
      fills: [{kind:"solid",color:"#324b3e",opacity:1}],
      filters:[{kind:"glow",color:"#aaffcc",radius:12,strength:.8}],
      blendMode:"normal",opacity:1,mask:"none",clipChildren:false
    }};
    const generated = exportRbxmx(doc,"static");
    const sourceXml = generated.files.find(file=>file.className==="ScreenGui")!.content!;
    const decorationIndex = sourceXml.indexOf("__RoforgeAppearanceImage");
    const buttonIndex = sourceXml.indexOf("Comprar &amp; voltar");
    expect(decorationIndex).toBeGreaterThan(0);
    expect(buttonIndex).toBeGreaterThan(decorationIndex);
    expect(sourceXml.slice(decorationIndex,buttonIndex)).not.toContain("button-1");
    expect(sourceXml).toContain("__RoforgeGraphicAppearance");
  });
  it("renders native text overlays above baked effects while retaining source button input", () => {
    const doc = sampleDocument();
    const button=doc.root.children[0].children[0];
    button.editorData={graphicAppearance:{
      fills:[{kind:"solid",color:"#264935",opacity:1}],
      filters:[{kind:"blur",radius:3}],blendMode:"normal",opacity:1,mask:"none",clipChildren:false
    }};
    const staticOutput=exportRbxmx(doc,"static");
    const gui=staticOutput.files.find(file=>file.className==="ScreenGui")?.content ?? "";
    expect(gui).toContain("__RoforgeAppearanceImage");
    expect(gui).toContain("__RoforgeTextOverlay");
    expect(gui).toContain("button-1");
    expect(staticOutput.xml).toContain("__RoforgeTextOverlay");
    expect(staticOutput.xml).toContain("GetPropertyChangedSignal");
    const scriptedOutput=exportRbxmx(doc,"scripted");
    expect(scriptedOutput.xml).toContain("__RoforgeTextOverlay");
    expect(scriptedOutput.xml).toContain('GetPropertyChangedSignal');
  });
  it("does not overlay interactive text boxes or promise unsupported rasterized effects", () => {
    const doc=sampleDocument();
    const textbox=createNodeForClass("TextBox","editable-box");
    textbox.editorData={graphicAppearance:{
      fills:[{kind:"solid",color:"#264935",opacity:1}],filters:[{kind:"glow",color:"#aaffcc",radius:8,strength:1}],
      blendMode:"normal",opacity:1,mask:"none",clipChildren:false
    }};
    const result=exportRbxmx(addChild(doc,doc.root.id,textbox),"static");
    expect(result.warnings.some(w=>w.includes("TextBox")&&w.includes("desativados"))).toBe(true);
    const gui=result.files.find(file=>file.className==="ScreenGui")?.content ?? "";
    const textboxIndex=gui.indexOf("editable-box");
    expect(textboxIndex).toBeGreaterThan(0);
    expect(gui).not.toContain("__RoforgeTextOverlay");
  });

  it("serializes a native ScreenGui hierarchy, scripts and installation folders into a single XML model", () => {
    const doc = sampleDocument();
    const result = exportRbxmx(doc, "static");
    expect(result.xml).toMatch(/^<\?xml version="1.0"/);
    expect(result.xml).toContain('<Item class="Folder" referent="RBX1">');
    expect(result.xml).toContain("<string name=\"Name\">RoforgePackage</string>");
    expect(result.xml).toContain('<Item class="ScreenGui"');
    expect(result.xml).toContain('Painel &lt;principal&gt; &amp; mais');
    expect(result.xml).toContain("Abrir &quot;interface&quot; &amp; voltar");
    expect(result.xml).toContain('<UDim2 name="Size"><XS>0.5</XS><XO>8</XO><YS>0.3</YS><YO>6</YO></UDim2>');
    expect(result.xml).toContain('<ProtectedString name="Source">');
    expect(result.xml).toContain("ReplicatedStorage");
    expect(result.xml).toContain("StarterPlayerScripts");
    expect(result.xml).toContain("RoforgeUI.client");
    expect(result.xml).toContain("MotionController");
    expect(result.xml).toContain("rbxassetid://");
    expect(result.files.find((file) => file.className === "ScreenGui")?.content).toContain('<Item class="ScreenGui"');
    expect(result.files.some((file) => file.className === "ScreenGui")).toBe(true);
    // The static panel is native XML; the motion runtime may create decorative overlays.
    expect(result.files.find((file) => file.className === "ScreenGui")?.content).not.toContain('Instance.new(&quot;Frame&quot;)');
    expect(UiDocumentSchema.safeParse(doc).success).toBe(true);
  });

  it("supports scripted UI construction packaged as native ModuleScripts", () => {
    const result = exportRbxmx(sampleDocument(), "scripted");
    expect(result.files.some((file) => file.path.endsWith("/PanelFactory"))).toBe(true);
    expect(result.files.some((file) => file.className === "ScreenGui")).toBe(false);
    expect(result.xml).toContain("PanelFactory");
    expect(result.xml).toContain('Instance.new(&quot;ScreenGui&quot;)');
    expect(result.xml).toContain("RoforgeNodeId");
  });

  it("rejects malformed motion payloads and unknown element references", () => {
    const document = sampleDocument();
    expect(UiDocumentSchema.safeParse({ ...document, motion: [
      { nodeId: "missing", trigger: "Activated", property: "Rotation", value: 10, duration: 0.5 }
    ] }).success).toBe(false);
    expect(UiDocumentSchema.safeParse({ ...document, motion: [
      { nodeId: "button-1", trigger: "Activated", property: "BackgroundTransparency", value: 2, duration: 0.5 }
    ] }).success).toBe(false);
    expect(UiDocumentSchema.safeParse({ ...document, motion: [
      { nodeId: "button-1", trigger: "Activated", property: "Rotation", value: 360, duration: 10, soundId: "javascript:alert(1)" }
    ] }).success).toBe(false);
  });

  it("writes exact enum tokens and sanitizes virtual paths", () => {
    const doc = sampleDocument();
    doc.root.name = "../my-panel";
    doc.root.children[0].children[0].properties.TextXAlignment = {
      type: "EnumItem", enumType: "TextXAlignment", value: "Center"
    };
    const result = exportRbxmx(doc, "static");
    expect(result.xml).toContain('<token name="TextXAlignment">2</token>');
    expect(result.files.find((file) => file.className === "ScreenGui")?.path).not.toContain("../");
    expect(result.files.find((file) => file.className === "ScreenGui")?.content).toContain("ScreenGui");
  });

  it("refuses unsupported Roblox classes and script-property smuggling", () => {
    const doc = sampleDocument();
    doc.root.children.push({
      id: "untrusted", name: "Something", className: "Script",
      properties: {}, children: []
    });
    expect(() => exportRbxmx(doc, "static")).toThrow("Classe Roblox não permitida");
    doc.root.children.pop();
    doc.root.children[0].properties.Source = "print('malicious')";
    expect(() => exportRbxmx(doc, "static")).toThrow("Propriedade inválida");
  });

  it("keeps published image IDs and shape metadata in native instances", () => {
    const doc = sampleDocument();
    const shape = createNodeForClass("ImageLabel", "shape-with-id");
    shape.properties.Image = "rbxassetid://12345";
    shape.editorData = { vectorShape: {
      kind: "polygon",
      points: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }],
      fill: "#ffffff", stroke: "#000000", strokeWidth: 0
    } };
    const result = exportRbxmx(addChild(doc, doc.root.id, shape), "static");
    expect(result.warnings).toHaveLength(0);
    expect(result.xml).toContain("<url>rbxassetid://12345</url>");
    expect(result.xml).toContain("__RoforgeVectorShape");
    expect(result.xml).toContain("&quot;kind&quot;:&quot;polygon&quot;");
  });

  it("flags external vector images instead of misrepresenting them as embedded Roblox assets", () => {
    const doc = sampleDocument();
    const node = createNodeForClass("ImageLabel", "vector-1");
    node.editorData = { vectorShape: {
      kind: "polygon",
      points: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }],
      fill: "#ffffff", stroke: "#000000", strokeWidth: 1
    } };
    const result = exportRbxmx(addChild(doc, doc.root.id, node), "static");
    expect(result.warnings).toHaveLength(1);
    expect(result.xml).toContain("Asset externo pendente");
  });
});


describe("Hybrid ScreenGui + world SurfaceGui package",()=>{
  it("exports a native hybrid panel with a named, anchored world Part and interactive client clone",()=>{
    const src=sampleDocument();
    const converted=convertDimensional({document:src,target:"3d",mode:"hybrid",nodeIds:["frame-1"],placement:"world"}).data;
    const exported=exportRbxmx(converted,"static");
    const world=exported.files.find(f=>f.path.startsWith("Workspace/RoforgeHybrid_"));
    expect(world?.className).toBe("Folder");
    expect(world?.content).toContain('<Item class="SurfaceGui"');
    expect(world?.content).toContain('<bool name="Anchored">true</bool>');
    const client=exported.files.find(f=>f.path==="StarterPlayerScripts/RoforgeUI.client")?.source;
    expect(client).toContain("RoforgeHybrid_");
    expect(client).toContain("surface.Adornee = part");
    expect(client).toContain("surface.Parent = playerGui");
    expect(exported.xml).toContain("RoforgeHybrid_");
    expect(exported.files.some(f=>f.className==="ScreenGui")).toBe(true);
    expect(src.spatialParts).toBeUndefined();
  });
  it("exports hybrid script-mode Part factories and a client controller",()=>{
    const hybrid=convertDimensional({document:sampleDocument(),target:"3d",mode:"hybrid",nodeIds:["frame-1"],placement:"world"}).data;
    const out=exportRbxmx(hybrid,"scripted");
    expect(out.files.some(f=>f.path==="ServerScriptService/RoforgeSurface.server")).toBe(true);
    expect(out.files.some(f=>f.path.endsWith("/SpatialFactory_part-frame-1"))).toBe(true);
    expect(out.files.find(f=>f.path==="StarterPlayerScripts/RoforgeUI.client")?.source).toContain("SpatialFactory_part-frame-1");
    expect(out.xml).toContain("RoforgeHybrid_");
  });
});


describe("HUD 3D SurfaceGui camera-relative export",()=>{
  it("creates a static single-Part HUD entirely on the client without Workspace installation",()=>{
    const hud=convertDimensional({document:sampleDocument(),target:"3d",mode:"normal",placement:"hud"}).data;
    const output=exportRbxmx(hud,"static");
    expect(output.files.some(x=>x.destination==="Workspace")).toBe(false);
    expect(output.files.some(x=>x.destination==="ServerScriptService")).toBe(false);
    expect(output.files.some(x=>x.className==="SurfaceGui")).toBe(true);
    const client=output.files.find(x=>x.path==="StarterPlayerScripts/RoforgeUI.client")?.source??"";
    expect(client).toContain('Instance.new("Part")');
    expect(client).toContain('surface.Adornee=part');
    expect(client).toContain('surface.Parent=playerGui');
    expect(client).toContain('RoforgeHudPose');
    expect(client).toContain('camera.CFrame');
    expect(client).toContain('RunService:BindToRenderStep');
    expect(client).not.toContain("ViewportFrame");
    expect(JSON.parse(output.files.find(x=>x.path==="InstallationManifest")!.content!).spatialTarget).toBe("hud");
  });
  it("generates advanced multiple HUD parts in scripted mode with independent pose",()=>{
    const hud=convertDimensional({document:sampleDocument(),target:"3d",mode:"advanced",placement:"hud"}).data;
    const out=exportRbxmx(hud,"scripted");
    const client=out.files.find(x=>x.path==="StarterPlayerScripts/RoforgeUI.client")?.source??"";
    expect(client.match(/createPart\(/g)?.length).toBeGreaterThan(2);
    expect(client).toContain('CFrame.new(');
    expect(client).toContain('entry.pose.Value');
    expect(out.files.some(f=>f.destination==="ServerScriptService")).toBe(false);
    expect(out.files.some(f=>f.path.includes("SpatialFactory_"))).toBe(true);
  });
  it("keeps 2D ScreenGui and renders a selected HUD 3D banner",()=>{
    const hud=convertDimensional({document:sampleDocument(),target:"3d",mode:"hybrid",
      nodeIds:["frame-1"],placement:"hud"}).data;
    const out=exportRbxmx(hud,"static");
    const client=out.files.find(x=>x.path==="StarterPlayerScripts/RoforgeUI.client")?.source??"";
    expect(client).toContain('screen.Parent=playerGui');
    expect(client).toContain('surface.Parent=playerGui');
    expect(client).toContain('HUD_part-frame-1');
    expect(out.files.some(x=>x.destination==="Workspace")).toBe(false);
  });
});
