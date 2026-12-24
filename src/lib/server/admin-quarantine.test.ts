import {describe,expect,it} from "vitest";
import {quarantinePath} from "./admin-quarantine";
const owner="1210dc9d-0e0f-440f-82ac-e03a05c67353",id="d2ce9837-d401-4325-9bc4-4637377a468d";
describe("quarantine storage paths",()=>{
 it("resolves package and version files",()=>{
  expect(quarantinePath(owner,id,"package","RoforgeStudio.rbxmx")).toBe(owner+"/"+id+"/package/RoforgeStudio.rbxmx");
  expect(quarantinePath(owner,id,"versions/"+id,"folder/file.lua")).toContain("/versions/"+id+"/folder/file.lua");
 });
 it.each(["../secret","/secret","a//b","a/./b"])("rejects traversal %s",path=>{
  expect(quarantinePath(owner,id,"package",path)).toBeNull();
 });
});
