import {describe,it,expect} from "vitest";
import {prepareStudioBuild,prepareStudioPatch,prepareStudioBind,StudioInsertAssetTypeSchema} from "./protocol";
import {DEFAULT_SPATIAL3D} from "@/lib/ui/editor3d";
const documentId="22222222-2222-4222-8222-222222222222";
const doc={schemaVersion:"1.0",name:"Inventory",root:{id:"screen",className:"ScreenGui",name:"InventoryUI",
  properties:{Enabled:true},children:[{id:"frame",className:"Frame",name:"Panel",
    properties:{Size:{type:"UDim2",x:{scale:0.5,offset:0},y:{scale:0.5,offset:0}}},children:[]}]}};
describe("Roforge Studio protocol",()=>{
  it("constrói um documento UI tipado sem alterar a entrada",()=>{
    const result=prepareStudioBuild({documentId,document:doc});
    expect(result.document.root.children[0].name).toBe("Panel");
    expect(doc.root.children[0].properties.Size.type).toBe("UDim2");
  });
  it("recusa scripts e referências que tentem alterar Source",()=>{
    const bad=structuredClone(doc) as typeof doc;
    (bad.root.children[0] as {className:string}).className="LocalScript";
    expect(()=>prepareStudioBuild({documentId,document:bad})).toThrow();
    expect(()=>prepareStudioPatch({documentId,operations:[{op:"setProperty",nodeId:"frame",property:"Source",value:"print(1)"}]})).toThrow();
  });
  it("valida lote de edições e limite máximo",()=>{
    expect(prepareStudioPatch({documentId,operations:[{op:"renameNode",nodeId:"frame",name:"Inventory"}]}).operations).toHaveLength(1);
    expect(()=>prepareStudioPatch({documentId,operations:Array.from({length:101},()=>({op:"renameNode",nodeId:"frame",name:"Inventory"}))})).toThrow();
  });
  it("normaliza IDs de assets sem aceitar strings arbitrárias",()=>{
    expect(prepareStudioBind({documentId,nodeId:"frame",property:"Image",assetId:"12345"}).operations[0].value).toBe("rbxassetid://12345");
    expect(()=>prepareStudioBind({documentId,nodeId:"frame",property:"Image",assetId:"123;print(1)"})).toThrow();
  });
  it("impede mídia embutida não verificada",()=>{
    const uploaded=structuredClone(doc) as unknown as Record<string,unknown>;
    const root=uploaded.root as {children:Array<Record<string,unknown>>};
    root.children[0].editorData={uploadedImage:{fileName:"image.png",mimeType:"image/png",dataUrl:"data:image/png;base64,iVBORw0KGgo="}};
    expect(()=>prepareStudioBuild({documentId,document:uploaded})).toThrow();
  });
});


describe("Roforge Studio spatial destination contract",()=>{
  it("preserves HUD destination and distance in the queued Direct Build",()=>{
    const hud={...doc,spatial3d:{...DEFAULT_SPATIAL3D,position:{x:0,y:0,z:0}},
      spatialMode:"normal",spatialTarget:"hud",hudDistance:12};
    const prepared=prepareStudioBuild({documentId,document:hud});
    expect(prepared.document.spatialTarget).toBe("hud");
    expect(prepared.document.hudDistance).toBe(12);
    expect(prepared.document.spatial3d?.position).toEqual({x:0,y:0,z:0});
  });
  it("retains legacy world behavior and rejects HUD destination without spatial layers",()=>{
    const world={...doc,spatial3d:DEFAULT_SPATIAL3D};
    expect(prepareStudioBuild({documentId,document:world}).document.spatialTarget).toBeUndefined();
    expect(()=>prepareStudioBuild({documentId,document:{...doc,spatialTarget:"hud"}})).toThrow();
    expect(()=>prepareStudioBuild({documentId,document:{...world,spatialTarget:"hud",hudDistance:100}})).toThrow();
  });
});

describe("Inserção de assets no Studio",()=>{
  it("aceita referências de áudio e animação e reserva modelos ao fluxo nativo",()=>{
    expect(StudioInsertAssetTypeSchema.safeParse("Sound").success).toBe(true);
    expect(StudioInsertAssetTypeSchema.safeParse("Animation").success).toBe(true);
    expect(StudioInsertAssetTypeSchema.safeParse("Model").success).toBe(false);
  });
});

describe("Responsividade no Direct Build", () => {
  it("preserva a opção fixa e o contorno ao enviar ao plugin", () => {
    const source = { ...doc, root: { ...doc.root, children: [{
      id: "fixed", className: "Frame", name: "Fixo", children: [],
      properties: { Position: { type: "UDim2", x: { scale: 0, offset: 20 }, y: { scale: 0, offset: 10 } },
        Size: { type: "UDim2", x: { scale: 0.25, offset: 0 }, y: { scale: 0.25, offset: 0 } } },
      editorData: { responsiveMode: "fixed", graphicStroke: { style: "solid", color: "#ff8800", width: 2, dash: 12, gap: 6 } }
    }] } };
    const result = prepareStudioBuild({ documentId, document: source }).document.root.children[0];
    expect(result.editorData?.responsiveMode).toBe("fixed");
    expect(result.editorData?.graphicStroke?.color).toBe("#ff8800");
    expect(result.properties.Size).toEqual({ type: "UDim2", x: { scale: 0, offset: 240 }, y: { scale: 0, offset: 135 } });
  });
});
