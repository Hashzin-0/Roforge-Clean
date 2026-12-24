import {describe,expect,it} from "vitest";
import {showcaseContour} from "./showcase-contour";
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
