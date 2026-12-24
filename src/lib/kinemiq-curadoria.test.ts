import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {NextRequest} from "next/server";
import {expect,it} from "vitest";
import batch from "../../assets/curadoria-kinemiq-20261221.json";
import {getAssetEntry} from "./resource-catalog";
import {assetDownload} from "./server/catalog-domain-api";

it("serve 14 recursos de animação CC0 compatíveis com o manequim de referência",async()=>{
 const sha=(b:Buffer)=>createHash("sha256").update(b).digest("hex");
 expect(batch).toHaveLength(14);
 const clips=batch.flatMap(row=>row.parts);
 expect(clips).toHaveLength(17);
 expect(new Set(clips.map(clip=>clip.motionSha256)).size).toBe(clips.length);
 expect(clips.every(clip=>clip.animatedChannels>=8)).toBe(true);
 const rig=batch[0].rig;
 expect(rig.bones).toBe(66);
 expect(sha(await readFile("public"+rig.file))).toBe(rig.sha256);
 for(const row of batch){
  const item=await getAssetEntry(row.slug);
  expect(item?.categories).toEqual(["animations"]);
  expect(item?.license).toBe("CC0-1.0");
  expect(item?.sourceUrl).toBe(row.sourceUrl);
  expect(item?.downloadUrl).toBe(row.file);
  expect(item?.previewKind).toBe("none");
  const bytes=await readFile("public"+row.file);
  expect(bytes.length).toBe(row.bytes);
  expect(sha(bytes)).toBe(row.sha256);
  const response=await assetDownload(new NextRequest("https://example.test/assets/"+row.slug+"/download"),row.slug);
  expect(response.status).toBe(200);
  expect(sha(Buffer.from(await response.arrayBuffer()))).toBe(row.sha256);
 }
},30000);
