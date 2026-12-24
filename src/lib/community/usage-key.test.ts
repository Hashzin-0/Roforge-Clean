import {describe,it,expect} from "vitest";
import {isUsageKey,usageEndpoint} from "./usage-key";
describe("chaves de utilização",()=>{
 it("aceita chaves canônicas e seleciona a API de assets",()=>{
  expect(usageEndpoint("catalog:api:docs-changelog")).toBe("/api/v3/community/usage/catalog%3Aapi%3Adocs-changelog");
  expect(usageEndpoint("catalog:asset:wood-texture")).toBe("/api/v3.5/community/usage/catalog%3Aasset%3Awood-texture");
 });
 it("descarta caminhos de página e entradas malformadas antes de fazer requisições",()=>{
  for(const key of ["/catalogo/api/docs-changelog","%2Fcatalogo%2Fapi","catalog:api:../x","","catalog:unknown:test"]){
   expect(isUsageKey(key)).toBe(false);expect(usageEndpoint(key)).toBeNull();
  }
 });
});
