import { describe, expect, it } from "vitest";
import { imageTintMatrix, previewSliceEdges, previewSpritePlacement } from "./roblox-image-preview";
describe("Roblox image preview geometry", () => {
  it("selects source sprites without showing neighboring frames", () => {
    expect(previewSpritePlacement({width:256,height:128},{width:64,height:64},{x:64,y:0,width:64,height:64},"Stretch"))
      .toEqual({left:-64,top:0,width:256,height:128});
  });
  it("preserves source aspect for Fit and Crop", () => {
    const area={width:100,height:100}, sprite={x:0,y:0,width:200,height:100}, source={width:200,height:100};
    expect(previewSpritePlacement(source,area,sprite,"Fit")).toMatchObject({top:25,width:100,height:50});
    expect(previewSpritePlacement(source,area,sprite,"Crop")).toMatchObject({left:-50,width:200,height:100});
  });
  it("computes independent nine-slice borders and tint matrix", () => {
    expect(previewSliceEdges({width:100,height:100},{min:{x:10,y:20},max:{x:80,y:90}},2))
      .toEqual({top:40,right:40,bottom:20,left:20});
    expect(imageTintMatrix({r:0.5,g:1,b:0})).toBe("0.5 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0");
  });
});
