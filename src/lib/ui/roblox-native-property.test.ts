import { describe, expect, it } from "vitest";
import { addChild, createDefaultDocument, createNodeForClass } from "./editor-document";
import { UiDocumentSchema } from "./schema";
import { exportRbxmx } from "./rbxmx-export";
import { exportLuau } from "./luau-export";
import { getComponentProperties } from "@/lib/registry/components";
import { robloxEnumToken } from "./roblox-enums";

describe("native Roblox image and gradient property parity", () => {
  it("edits and exports SliceCenter Rect in the exact RBXMX Rect2D representation", () => {
    const image=createNodeForClass("ImageLabel","img");
    image.properties.SliceCenter={type:"Rect",min:{x:12,y:8},max:{x:36,y:40}};
    image.properties.SliceScale=2;
    image.properties.ScaleType={type:"EnumItem",enumType:"ScaleType",value:"Slice"};
    const document=addChild(createDefaultDocument(),"screen-root",image);
    expect(UiDocumentSchema.safeParse(document).success).toBe(true);
    const xml=exportRbxmx(document,"static").xml;
    expect(xml).toContain('<Rect2D name="SliceCenter"><min><X>12</X><Y>8</Y></min><max><X>36</X><Y>40</Y></max></Rect2D>');
    expect(xml).toContain('<float name="SliceScale">2</float>');
    expect(exportLuau(document)).toContain(".SliceCenter = Rect.new(12, 8, 36, 40)");
  });
  it("supplies typed native Rect, gradient enum metadata and official tokens", () => {
    const imageDefs=getComponentProperties("ImageLabel");
    expect(imageDefs.find(x=>x.name==="SliceCenter")?.type).toBe("Rect");
    expect(imageDefs.find(x=>x.name==="SliceScale")?.type).toBe("number");
    const gradientDefs=getComponentProperties("UIGradient");
    expect(gradientDefs.find(x=>x.name==="Type")?.enumOptions)
      .toEqual(["Linear","Radial","Conical","Elliptical"]);
    expect(gradientDefs.find(x=>x.name==="TileMode")?.enumOptions)
      .toEqual(["Clamp","Repeat","Mirror"]);
    expect(robloxEnumToken("GradientType","Conical")).toBe(2);
    expect(robloxEnumToken("GradientTileMode","Mirror")).toBe(2);
  });
});
