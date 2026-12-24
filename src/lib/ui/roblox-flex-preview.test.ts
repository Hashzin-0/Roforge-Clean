import {describe,it,expect} from "vitest";
import {previewFlexItem,previewFlexDistribution} from "./roblox-flex-preview";
import {createNodeForClass} from "./editor-document";
const en=(enumType:string,value:string)=>({type:"EnumItem" as const,enumType,value});
describe("Roblox UIListLayout and UIFlexItem semantics",()=>{
  it("honors fill and alignment between child items",()=>{
    const layout=createNodeForClass("UIListLayout","list");
    layout.properties.FillDirection=en("FillDirection","Horizontal");
    layout.properties.HorizontalFlex=en("UIFlexAlignment","SpaceBetween");
    layout.properties.VerticalFlex=en("UIFlexAlignment","Fill");
    expect(previewFlexDistribution(layout,true,"center","center")).toEqual({justifyContent:"space-between",alignItems:"stretch"});
  });
  it("resolves Custom GrowRatio and ShrinkRatio into flex sizing",()=>{
    const layout=createNodeForClass("UIListLayout","list"),child=createNodeForClass("Frame","frame");
    const flex=createNodeForClass("UIFlexItem","flex");
    flex.properties.FlexMode=en("UIFlexMode","Custom");
    flex.properties.GrowRatio=2;
    flex.properties.ShrinkRatio=0.5;
    flex.properties.ItemLineAlignment=en("ItemLineAlignment","End");
    child.children.push(flex);
    expect(previewFlexItem(child,layout)).toEqual({flexGrow:2,flexShrink:0.5,flexBasis:"auto",alignSelf:"flex-end"});
  });
});
