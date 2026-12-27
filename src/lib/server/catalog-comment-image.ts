import sharp from "sharp";
import {COMMENT_IMAGE_LIMIT,COMMENT_IMAGE_TYPES} from "@/lib/catalog-conversation";

export const COMMENT_IMAGE_BUCKET="roforge-catalog-comments";
const formats={"image/png":"png","image/jpeg":"jpeg","image/webp":"webp"} as const;

export async function normalizeCommentImage(base64:string,mime:(typeof COMMENT_IMAGE_TYPES)[number]){
 if(!base64||base64.length>Math.ceil(COMMENT_IMAGE_LIMIT/3)*4||!(/^[A-Za-z0-9+/]+={0,2}$/.test(base64)))return null;
 const bytes=Buffer.from(base64,"base64");
 if(bytes.length>COMMENT_IMAGE_LIMIT||bytes.toString("base64")!==base64)return null;
 const kind=formats[mime];
 const signature=kind==="png"?bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):
  kind==="jpeg"?bytes.subarray(0,3).equals(Buffer.from([255,216,255])):
  kind==="webp"&&bytes.toString("ascii",0,4)==="RIFF"&&bytes.toString("ascii",8,12)==="WEBP";
 if(!signature)return null;
 try{
  const decoder=sharp(bytes,{limitInputPixels:16_000_000,failOn:"warning",animated:false});
  const meta=await decoder.metadata();
  if(meta.format!==kind||(meta.pages??1)>1)return null;
  const clean=await decoder.rotate().resize({width:1600,height:1600,fit:"inside",withoutEnlargement:true}).webp({quality:80}).toBuffer();
  return clean.length<=COMMENT_IMAGE_LIMIT?clean:null;
 }catch{return null;}
}
