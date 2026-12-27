import sharp from "sharp";
import {describe,expect,it} from "vitest";
import {normalizeCommentImage} from "./catalog-comment-image";
const sample=()=>sharp({create:{width:1620,height:20,channels:3,background:"red"}}).png().toBuffer();

describe("catalog comment image normalization",()=>{
 it("re-encodes the decoded pixels to bounded WebP and strips metadata",async()=>{
  const png=await sample();
  const clean=await normalizeCommentImage(png.toString("base64"),"image/png");
  expect(clean).not.toBeNull();
  expect(await sharp(clean!).metadata()).toMatchObject({format:"webp",width:1600});
  expect((await sharp(clean!).metadata()).exif).toBeUndefined();
 });
 it("refuses a mismatched media type, invalid raster, oversized input and malformed base64",async()=>{
  const png=await sample();
  expect(await normalizeCommentImage(png.toString("base64"),"image/jpeg")).toBeNull();
  expect(await normalizeCommentImage(png.subarray(0,32).toString("base64"),"image/png")).toBeNull();
  expect(await normalizeCommentImage("x".repeat(2_000_004),"image/png")).toBeNull();
  expect(await normalizeCommentImage(png.toString("base64")+"!","image/png")).toBeNull();
 });
});
