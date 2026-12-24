import {describe,it,expect} from "vitest";
import {classifyRelation} from "./community-relations-api";
describe("Community relationship intent",()=>{
 it("separates requirements from optional combinations",()=>{
  for(const rel of ["requires","optional","development","incompatible"])expect(classifyRelation(rel)).toBe("dependency");
  for(const rel of ["works_with","similar"])expect(classifyRelation(rel)).toBe("combination");
 });
});
