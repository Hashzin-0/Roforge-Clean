import {describe, expect, it} from "vitest";
import {silhouettePath, targetForPet, trackStroke} from "./interactions";

describe("cursor pet interactions",()=>{
 it("gives every coat its own target",()=>{
  const pets=["black","orange","dog","pug","dachshund","hamster","rabbit"];
  expect(pets.map(targetForPet)).toEqual(["laser","amber-laser","bone","ball","rope","seed","carrot"]);
  expect(new Set(pets.map(targetForPet)).size).toBe(pets.length);
 });
 it("recognizes strokes in either direction without treating hand jitter as a stroke",()=>{
  const origin={x:30,y:35};
  for(const point of [{x:30,y:26},{x:30,y:44},{x:21,y:35},{x:39,y:35},{x:36,y:41}]){
   expect(trackStroke(origin,point,false)).toBe(true);
  }
  expect(trackStroke(origin,{x:33,y:38},false)).toBe(false);
  expect(trackStroke(origin,origin,true)).toBe(true);
 });
 it("makes an SVG path from the rig's silhouette, not a rectangular hit box",()=>{
  expect(silhouettePath([[0,0,4,0,2,4]])).toBe("M1 2Q0 0 2 0Q4 0 3 2Q2 4 1 2Z");
  expect(silhouettePath([[0,0,1,1],[0,0,1,2,Infinity,3],[]])).toBe("");
 });
});
