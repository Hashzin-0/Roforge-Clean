import {describe,expect,it} from "vitest";
import {skyUrl,loadRobloxAssets} from "./roblox-assets";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {join} from "node:path";
import {fetchAssetChunk} from "./server/asset-fetch";
import {assetDownloadInfo} from "./asset-download-info";
describe("Roblox assets",()=>{
 it("pins original files and rejects traversal",()=>{
  expect(skyUrl("assets/models/props/forest/stone_well/stone_well.glb")).toContain("/4e1a95797d6f7a207ec57c901d6961643252fec9/");
  expect(()=>skyUrl("assets/models/../../private.glb")).toThrow();
 });
 it("separates licensed downloads from Creator Store references",async()=>{
  const items=await loadRobloxAssets();
  expect(new Set(items.map(x=>x.slug)).size).toBe(items.length);
  const sky=items.find(x=>x.remote?.provider==="skyrally")!;
  expect(assetDownloadInfo(sky)).toHaveProperty("downloads");
  expect(items.length).toBeGreaterThanOrEqual(10000);
  const store=items.find(x=>x.remote?.provider==="roblox-store");
  if(store)expect(assetDownloadInfo(store)).not.toHaveProperty("downloads");
 });
 it("verifica os GLBs licenciados e o primeiro trecho MCP",async()=>{
  const items=await loadRobloxAssets();
  for(const item of items){
   if(item.remote?.provider!=="skyrally")continue;
   const bytes=await readFile(join(process.cwd(),"public/assets/files/skyrally",item.remote.sha256+".glb"));
   expect(bytes.length).toBe(item.remote.bytes);
   expect(createHash("sha256").update(bytes).digest("hex")).toBe(item.remote.sha256);
  }
  const chunk=await fetchAssetChunk(items.find(x=>x.remote?.provider==="skyrally")!,0);
  expect(Buffer.from(chunk.data,"base64").subarray(0,4).toString()).toBe("glTF");
 });
});

