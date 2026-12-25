import {describe,expect,it,vi} from "vitest";
import {discoverEngine,engineRegistry,nativeDataset} from "./training-sources";

const first="a".repeat(40),next="b".repeat(40),foreign="c".repeat(40);
const refs={pullRequests:[
 {ref:"refs/pr/1",targetCommit:first}, {ref:"refs/pr/2",targetCommit:next}, {ref:"refs/pr/3",targetCommit:foreign},
 {ref:"refs/pr/4",targetCommit:"main"}, {ref:"refs/pr/5",targetCommit:foreign}]};
const pr=(num:number,name="TheSawX0",status="draft")=>({num,author:{name},status,isPullRequest:true});
function hub(source:unknown,pulls:unknown) {
 return vi.fn<typeof fetch>(async input=>Response.json(String(input).includes("/refs?")?source:pulls));
}

describe("training sources",()=>{
 it("tracks the latest maintainer SHA and keeps the approved worker pin",async()=>{
  const fetcher=hub(refs,{discussions:[pr(1),pr(2),pr(3,"contributor"),pr(4),pr(5,"TheSawX0","merged")]});
  const found=await discoverEngine("audio",fetcher);
  expect(found).toMatchObject({discovery:"ok",live:{ref:"refs/pr/2",revision:next,status:"draft"},nativeRevision:engineRegistry.audio.nativeRevision});
  expect(fetcher).toHaveBeenCalledTimes(2);
  expect(fetcher.mock.calls.every(([url,opts])=>String(url).startsWith("https://huggingface.co/api/models/TheSawX0/")&&opts?.redirect==="error")).toBe(true);
 });
 it("distinguishes no eligible PR from unavailable metadata",async()=>{
  expect(await discoverEngine("3d",hub(refs,{discussions:[]}))).toMatchObject({live:null,discovery:"ok"});
  expect(await discoverEngine("3d",hub({},{}))).toMatchObject({live:null,discovery:"unavailable"});
 });
 it("resolves only immutable operator-approved datasets",()=>{
  const registry=JSON.stringify({"3d":[{repo:"owner/dataset",revision:first}]});
  expect(nativeDataset("3d","",registry)).toEqual({repo:"owner/dataset",revision:first});
  expect(nativeDataset("3d","other/dataset",registry)).toBeNull();
  expect(nativeDataset("audio","",registry)).toBeNull();
  expect(nativeDataset("3d","",registry.replace(first,"main"))).toBeNull();
 });
});
