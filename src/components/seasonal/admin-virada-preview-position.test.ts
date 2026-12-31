import {describe,expect,it} from "vitest";
import {clampViradaPosition,initialViradaPosition,viradaDragPoint} from "./admin-virada-preview-position";

describe("draggable New Year admin preview control",()=>{
  const mobile={left:0,top:0,width:390,height:844},size={width:76,height:44};
  it("starts in the lower left without extending outside the viewport",()=>{
    expect(initialViradaPosition(mobile,size)).toEqual({x:16,y:782});
  });
  it("bounds the whole control when dragged or the viewport changes size",()=>{
    expect(clampViradaPosition({x:-200,y:2000},mobile,size)).toEqual({x:8,y:792});
    expect(clampViradaPosition({x:999,y:-50},mobile,size)).toEqual({x:306,y:8});
    const zoomed={left:70,top:100,width:180,height:250};
    expect(clampViradaPosition({x:999,y:-50},zoomed,size)).toEqual({x:166,y:108});
  });
  it("ignores jitter before opening a drag, then tracks constrained movement",()=>{
    const origin={x:40,y:120},start={x:50,y:130};
    expect(viradaDragPoint(origin,start,{x:52,y:132},mobile,size)).toBeNull();
    expect(viradaDragPoint(origin,start,{x:180,y:330},mobile,size)).toEqual({x:170,y:320});
    expect(viradaDragPoint(origin,start,{x:900,y:1000},mobile,size)).toEqual({x:306,y:792});
  });
});

