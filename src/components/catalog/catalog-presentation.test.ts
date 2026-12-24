import {describe,expect,it} from "vitest";
import {catalogPresentationTags,catalogPresentationUrl} from "./catalog-presentation";
describe("catalog presentation",()=>{
 it("accepts local and secure URLs",()=>{
  expect(catalogPresentationUrl("/assets/files/art.webp")).toBe("/assets/files/art.webp");
  expect(catalogPresentationUrl("https://example.com/avatar.png")).toBe("https://example.com/avatar.png");
 });
 it("rejects executable, protocol-relative and credential-bearing URLs",()=>{
  for(const url of ["javascript:alert(1)","//example.com","https://user:pass@example.com","/\\\\example.com","http://example.com"])
   expect(catalogPresentationUrl(url)).toBeUndefined();
 });
 it("deduplicates and trims labels",()=>{
  expect(catalogPresentationTags([" UI ","3D","UI",""])).toEqual(["UI","3D"]);
 });
});
