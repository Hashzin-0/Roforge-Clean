import { NextRequest, NextResponse } from "next/server";
import { liveIdentity } from "@/lib/server/mcp-live";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { adminAssetsDb, assetUploadStatus, publishAsset, PublishSchema, AssetError } from "@/lib/server/studio-assets";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=30;
const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
function json(data:unknown,status=200){return NextResponse.json(data,{status,headers});}
export async function POST(request:NextRequest){
  const identity=await liveIdentity(request);
  if(!identity)return json({error:"AUTH_REQUIRED"},401);
  if(!checkRateLimit("studio-publish:"+identity.userId,5,60000).allowed)return json({error:"RATE_LIMITED"},429);
  const length=Number(request.headers.get("content-length")??0);
  if(length>21_000_000)return json({error:"FILE_SIZE_LIMIT"},413);
  try{
    if(!request.headers.get("content-type")?.startsWith("multipart/form-data"))return json({error:"MULTIPART_REQUIRED"},415);
    const form=await request.formData();
    const file=form.get("file");
    const raw=form.get("metadata");
    if(!(file instanceof File)||typeof raw!=="string"||raw.length>20000)return json({error:"INVALID_UPLOAD"},400);
    const metadata=PublishSchema.parse(JSON.parse(raw));
    if(file.size<1||file.size>20_000_000||file.type!==metadata.mime_type||file.name!==metadata.filename)return json({error:"INVALID_FILE"},400);
    const bytes=Buffer.from(await file.arrayBuffer());
    return json(await publishAsset(adminAssetsDb(),identity.userId,metadata,bytes),202);
  }catch(error){
    if(error instanceof AssetError)return json({error:error.code,message:error.message},error.code==="ROBLOX_NOT_CONNECTED"?409:400);
    return json({error:"INVALID_UPLOAD"},400);
  }
}
export async function GET(request:NextRequest){
  const identity=await liveIdentity(request);
  if(!identity)return json({error:"AUTH_REQUIRED"},401);
  try{
    const uploadId=request.nextUrl.searchParams.get("id");
    if(!uploadId||!(/^[0-9a-fA-F-]{36}$/.test(uploadId)))return json({error:"INVALID_ID"},400);
    return json(await assetUploadStatus(adminAssetsDb(),identity.userId,uploadId));
  }catch(error){
    if(error instanceof AssetError)return json({error:error.code,message:error.message},400);
    return json({error:"ASSET_STATUS_FAILED"},500);
  }
}
