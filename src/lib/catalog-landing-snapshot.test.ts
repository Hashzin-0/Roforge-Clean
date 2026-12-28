import {describe,expect,it} from "vitest";
import {releaseBuiltLandingPage,type BuiltLandingPage} from "./catalog-landing-snapshot";

describe("catalog landing snapshot",()=>{
 it("applies per-request policies without leaking downloads or mutating the artifact",()=>{
  const page:BuiltLandingPage={
   total:30,nextOffset:6,items:[
    {title:"First",href:"/first",resourceKey:"first",availability:"available",availableDownloadUrl:"/first.zip"},
    {title:"Second",href:"/second",resourceKey:"second",availability:"soon",availableDownloadUrl:"/second.zip"},
    {title:"Third",href:"/third",resourceKey:"third",availability:"development"},
   ],
  };
  const released=releaseBuiltLandingPage(page,new Map([["first","development"],["second","available"]]));
  expect(released).toMatchObject({total:30,nextOffset:6});
  expect(released.items.map(item=>[item.availability,item.downloadUrl])).toEqual([
   ["development",undefined],["available","/second.zip"],["development",undefined],
  ]);
  expect(released.items.every(item=>!("availableDownloadUrl" in item))).toBe(true);
  expect(releaseBuiltLandingPage(page,new Map()).items.map(item=>[item.availability,item.downloadUrl])).toEqual([
   ["available","/first.zip"],["soon",undefined],["development",undefined],
  ]);
 });
});
