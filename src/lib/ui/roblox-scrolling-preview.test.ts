import {describe,it,expect} from "vitest";
import {previewCanvasDimensions,previewScrollAxes} from "./roblox-scrolling-preview";
import {createNodeForClass} from "./editor-document";
describe("ScrollingFrame native preview",()=>{
  it("computes UDim2 CanvasSize in screen pixels",()=>{
    const node=createNodeForClass("ScrollingFrame","scroll");
    node.properties.CanvasSize={type:"UDim2",x:{scale:1,offset:100},y:{scale:0,offset:900}};
    expect(previewCanvasDimensions(node,300,200)).toEqual({width:400,height:900});
  });
  it("extends canvas to children when AutomaticCanvasSize applies",()=>{
    const node=createNodeForClass("ScrollingFrame","scroll");
    node.properties.AutomaticCanvasSize={type:"EnumItem",enumType:"AutomaticSize",value:"Y"};
    node.children.push(createNodeForClass("Frame","item"));
    node.children[0].properties.Position={type:"UDim2",x:{scale:0,offset:0},y:{scale:0,offset:500}};
    node.children[0].properties.Size={type:"UDim2",x:{scale:0,offset:100},y:{scale:0,offset:100}};
    node.children[0].properties.AnchorPoint={type:"Vector2",x:0,y:0};
    expect(previewCanvasDimensions(node,300,200)).toEqual({width:300,height:600});
  });
  it("enforces axis and enabled flags",()=>{
    const node=createNodeForClass("ScrollingFrame","scroll");
    node.properties.ScrollingDirection={type:"EnumItem",enumType:"ScrollingDirection",value:"Y"};
    expect(previewScrollAxes(node)).toEqual({x:false,y:true});
    node.properties.ScrollingEnabled=false;
    expect(previewScrollAxes(node)).toEqual({x:false,y:false});
  });
});
