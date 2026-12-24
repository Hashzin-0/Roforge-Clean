import {describe,it,expect} from "vitest";
import {previewGridCells,type PreviewGridLayout} from "./roblox-grid-preview";
const config:PreviewGridLayout={
 width:320,height:220,cellSize:{x:{scale:0,offset:100},y:{scale:0,offset:50}},
 cellPadding:{x:{scale:0,offset:10},y:{scale:0,offset:5}},fillDirection:"Horizontal",
 startCorner:"TopLeft",maxCells:0
};
describe("Roblox UIGridLayout placement",()=>{
  it("fills rows with native sized cells, not child Size",()=>{
    expect(previewGridCells(config,4)).toEqual([
      {left:0,top:0,width:100,height:50},{left:110,top:0,width:100,height:50},
      {left:220,top:0,width:100,height:50},{left:0,top:55,width:100,height:50}
    ]);
  });
  it("starts from bottom right and reverses the grid axes",()=>{
    expect(previewGridCells({...config,startCorner:"BottomRight",maxCells:2},3))
      .toEqual([{left:220,top:170,width:100,height:50},{left:110,top:170,width:100,height:50},{left:220,top:115,width:100,height:50}]);
  });
  it("fills vertically and bounds max cell count",()=>{
    expect(previewGridCells({...config,fillDirection:"Vertical",maxCells:2},3))
      .toEqual([{left:0,top:0,width:100,height:50},{left:0,top:55,width:100,height:50},{left:110,top:0,width:100,height:50}]);
  });
});
