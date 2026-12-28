import {describe,expect,it} from "vitest";
import {interpolateTagWidth,showcaseContour} from "./showcase-contour";
import {compactCount} from "./compact-count";

describe("contornos do catálogo",()=>{
 it("mantém o recorte de avatar separado da borda e acompanha o tamanho das tags",()=>{
  const a=showcaseContour(340,280,28,75,55,220);
  const b=showcaseContour(340,280,28,140,55,220);
  expect(a.outline).not.toBe(a.art);
  expect(a.outline).not.toBe(b.outline);
  expect(a.art).not.toBe(b.art);
  expect(a.outline).toMatch(/^M .* Z$/);
  expect(a.art).not.toMatch(/NaN|Infinity/);
 });
 it("interpola o recorte nos dois sentidos e termina no tamanho correto",()=>{
  for(const [from,to] of [[55,155],[155,55]]){
   expect(interpolateTagWidth(from,to,0,250)).toBe(from);
   const halfway=interpolateTagWidth(from,to,.25,250);
   expect(halfway).toBeGreaterThan(Math.min(from,to));
   expect(halfway).toBeLessThan(Math.max(from,to));
   expect(interpolateTagWidth(from,to,1,250)).toBe(to);
  }
  expect(interpolateTagWidth(0,26,.8,26)).toBeLessThanOrEqual(26);
  expect(interpolateTagWidth(26,0,.8,26)).toBeGreaterThanOrEqual(0);
 });
 it("muda só o trecho inferior quando a fila de tags muda",()=>{
  const a=showcaseContour(332,300,28,55,64,259);
  const b=showcaseContour(332,300,28,150,64,259);
  expect(a.outline.split(" L ").slice(0,4)).toEqual(b.outline.split(" L ").slice(0,4));
  expect(a.tagEdge).not.toBe(b.tagEdge);
  expect(showcaseContour(332,300,28,0,64,259).tagEdge).toBe("");
 });
 it("usa a geometria compacta apenas quando a grade mobile pede",()=>{
  for(const width of [143,175,192]){
   const ring=showcaseContour(width,184,49,width-43,30,160,4,true);
   const regular=showcaseContour(width,184,49,width-43,30,160,4);
   expect(ring.outline).not.toBe(regular.outline);
   expect(ring.art).not.toBe(ring.outline);
   expect(ring.art).not.toMatch(/NaN|Infinity/);
   expect(ring.tagCut).toBeGreaterThan(regular.tagCut);
   expect(ring.tagCut).toBeLessThanOrEqual(width-40);
   expect(ring.tagEdge).toContain(" 155");
   expect(showcaseContour(width,184,0,0,30,160,4,true).tagEdge).toBe("");
  }
 });
 it("gera caminhos finitos para cards estreitos",()=>{
  expect(showcaseContour(250,250,60,180,55,232).art).not.toMatch(/NaN|Infinity/);
 });
});
describe("contagens compactas",()=>{
 it("formata limites sem exibir milhares por extenso",()=>{
  expect([0,999,1000,1250,1000000,1000000000].map(compactCount)).toEqual(["0","999","1K","1,3K","1M","1B"]);
  expect(compactCount(NaN)).toBe("0");
 });
});
