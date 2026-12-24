import {describe,it,expect} from "vitest";
import {gradientStops,gradientCss} from "./roblox-gradient-preview";
import {createNodeForClass} from "./editor-document";
const grad=()=>createNodeForClass("UIGradient","gradient");
describe("Roblox gradient interpolation and appearance",()=>{
  it("interpolates color and alpha sequences at union of times",()=>{
    const node=grad();
    node.properties.Color={type:"ColorSequence",keypoints:[{time:0,color:{r:0,g:0,b:0}},{time:1,color:{r:1,g:1,b:1}}]};
    node.properties.Transparency={type:"NumberSequence",keypoints:[{time:0,value:0,envelope:0},{time:0.5,value:0.5,envelope:0},{time:1,value:1,envelope:0}]};
    expect(gradientStops(node)[1]).toEqual({time:0.5,color:{r:0.5,g:0.5,b:0.5},transparency:0.5});
  });
  it("supports official gradient types, scale, offset and repeat",()=>{
    const node=grad();node.properties.Type={type:"EnumItem",enumType:"GradientType",value:"Radial"};
    node.properties.TileMode={type:"EnumItem",enumType:"GradientTileMode",value:"Repeat"};
    node.properties.Offset={type:"Vector2",x:0.25,y:-0.5};
    expect(gradientCss(node)).toContain("repeating-radial-gradient(circle at 75% 0%");
    node.properties.Type={type:"EnumItem",enumType:"GradientType",value:"Conical"};
    expect(gradientCss(node)).toContain("conic-gradient(from");
    node.properties.Enabled=false;
    expect(gradientCss(node)).toBeUndefined();
  });
});
