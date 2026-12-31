import {describe,it,expect} from "vitest";
import {parseTreeDecor,treeRandom} from "./christmas-tree-3d";

describe("Christmas tree persistence",()=>{
  it("keeps only valid decorations and light indexes",()=>{
    const data=parseTreeDecor({ornaments:{0:"ruby",9:"gold",bad:"star",1000:"gift",3:"invalid"},offLights:[1,2,3,-1,5.5,1000,"7"]});
    expect(data).toEqual({ornaments:{0:"ruby",9:"gold"},offLights:[1,2,3]});
  });
  it("rejects malformed or missing progress",()=>{
    expect(parseTreeDecor(null)).toBeNull();
    expect(parseTreeDecor({ornaments:{}})).toBeNull();
    expect(parseTreeDecor({ornaments:{4:"ice"},offLights:[]})).toEqual({ornaments:{4:"ice"},offLights:[]});
  });
  it("rebuilds the exact same procedural branches for persisted anchors",()=>{
    const a=treeRandom(712205),b=treeRandom(712205),values=Array.from({length:80},()=>a());
    expect(Array.from({length:80},()=>b())).toEqual(values);
    expect(values.every(n=>n>=0&&n<1)).toBe(true);
  });
});
