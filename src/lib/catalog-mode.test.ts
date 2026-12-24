import {describe,expect,it} from "vitest";
import {catalogDisplayMode} from "./catalog-mode";
describe("adaptive catalog",()=>{
 it("promotes the only published resource to the full page",()=>expect(catalogDisplayMode(1)).toBe("single"));
 it("uses an in-page drawer for two through ten resources",()=>{for(let i=2;i<=10;i++)expect(catalogDisplayMode(i)).toBe("drawer");});
 it("switches to on-demand detail pages once eleven are published",()=>expect(catalogDisplayMode(11)).toBe("pages"));
 it("does not count unpublished resources",()=>expect(catalogDisplayMode(0)).toBe("empty"));
 it("rejects invalid counts",()=>expect(()=>catalogDisplayMode(-1)).toThrow());
});
