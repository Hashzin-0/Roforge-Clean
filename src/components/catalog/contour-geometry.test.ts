import {describe,expect,it} from "vitest";
import {connectedDownloadPath,roundedPolygon} from "./contour-geometry";

describe("contornos responsivos",()=>{
 it("respeita raios diferentes em cada vértice sem ultrapassar arestas curtas",()=>{
  const points=[{x:0,y:0},{x:80,y:0},{x:80,y:20},{x:0,y:20}];
  const path=roundedPolygon(points,[8,2,100,0]);
  expect(path).toContain("Q 0 0 8 0");
  expect(path).toContain("Q 80 0 80 2");
  expect(path).toContain("Q 80 20 70 20");
  expect(path).not.toMatch(/NaN|Infinity/);
 });
 it("arredonda também os vértices côncavos",()=>{
  const path=roundedPolygon([{x:0,y:0},{x:80,y:0},{x:80,y:20},{x:20,y:20},{x:20,y:80},{x:0,y:80}],12);
  expect(path).toMatch(/^M /);
  expect(path.match(/Q /g)).toHaveLength(6);
  expect(path).not.toMatch(/NaN|Infinity/);
 });
 it("acompanha as medidas reais das duas áreas de texto",()=>{
  const word={left:0,top:0,right:160,bottom:48};
  const label={left:90,top:54,right:320,bottom:110};
  const first=connectedDownloadPath(320,110,word,label);
  const resized=connectedDownloadPath(400,130,{...word,right:200,bottom:58},{...label,left:110,top:64,bottom:130});
  expect(first).not.toBe(resized);
  expect(first).toContain("Q 160 51");
  expect(first).toContain("Q 90 51");
 });
});
