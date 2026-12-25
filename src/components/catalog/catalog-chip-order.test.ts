import {describe,expect,it} from "vitest";
import {catalogChipSlots,cycleCatalogChip,reconcileChipOrder,sealTapAction} from "./catalog-chip-order";

describe("circular catalogue chips",()=>{
 it("moves the pressed tag to the tail and the next hidden tag fills the open slot",()=>{
  const initial=["a","b","c","d","e","f"];
  const updated=cycleCatalogChip(initial,"b");
  expect(updated).toEqual(["a","c","d","e","f","b"]);
  expect(catalogChipSlots(updated,3)).toEqual({visible:["a","c","d"],hidden:["e","f","b"]});
  expect(catalogChipSlots(initial,3).hidden.length).toBe(catalogChipSlots(updated,3).hidden.length);
 });
 it("returns to the precise original order after a complete cycle",()=>{
  const original=["a","b","c","d","e"];
  let restored=original;
  for(let i=0;i<original.length;i++)restored=cycleCatalogChip(restored,restored[0]);
  expect(restored).toEqual(original);
 });
 it("resurfaces one, two and three items at the end without inventing overflow",()=>{
  for(const original of [["a"],["a","b"],["a","b","c"]]){
   const updated=cycleCatalogChip(original,"a");
   expect(updated.at(-1)).toBe("a");expect(catalogChipSlots(updated,3).hidden).toEqual([]);
  }
 });
 it("always keeps at least one seal usable on very narrow cards and preserves the overflow count",()=>{
  const original=["a","b","c","d"];
  expect(catalogChipSlots(original,1,true)).toEqual({visible:["a"],hidden:["b","c","d"]});
  expect(catalogChipSlots(cycleCatalogChip(original,"a"),2,true)).toEqual({visible:["b"],hidden:["c","d","a"]});
  expect(catalogChipSlots(original.slice(0,1),2,true)).toEqual({visible:["a"],hidden:[]});
 });
 it("keeps the state consistent as available chips change and ignores unknown presses",()=>{
  expect(reconcileChipOrder(["c","b","a"],["b","c","d"])).toEqual(["c","b","d"]);
  expect(cycleCatalogChip(["c","b"],"a")).toEqual(["c","b"]);
 });
 it("requires two taps of the same seal on touch, but one click on desktop",()=>{
  expect(sealTapAction("touch",undefined,"a")).toBe("disclose");
  expect(sealTapAction("touch","a","a")).toBe("cycle");
  expect(sealTapAction("touch","a","b")).toBe("disclose");
  expect(sealTapAction("pen","a","b")).toBe("disclose");
  expect(sealTapAction("mouse",undefined,"a")).toBe("cycle");
 });
});
