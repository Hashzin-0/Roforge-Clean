import {NextRequest,NextResponse} from "next/server";
import {actorFrom} from "@/lib/server/community-phase4-core";
import {checkRateLimit} from "@/lib/server/rate-limit";
import {readBoundedJson} from "@/lib/server/request-guard";
import {isVoiceSameOrigin} from "@/lib/server/voice-origin";
import {VoiceDiagnostic} from "@/lib/voice/diagnostics";

export const runtime="nodejs";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
const refuse=(error:string,status:number)=>NextResponse.json({error},{status,headers});

export async function POST(request:NextRequest){
 if(!isVoiceSameOrigin(request))return refuse("ORIGIN_NOT_ALLOWED",403);
 const input=await readBoundedJson(request,1024);
 if(!input.ok)return input.response;
 const data=VoiceDiagnostic.safeParse(input.data);
 if(!data.success)return refuse("INVALID_DIAGNOSTIC",400);
 const actor=await actorFrom(request);
 if(!actor)return refuse("UNAUTHORIZED",401);
 if(!checkRateLimit("voice-diagnostics:"+actor.id,30,60_000).allowed)return refuse("RATE_LIMITED",429);
 // Vercel captures this server-side event. Never log transcripts, arguments,
 // user IDs, source errors, request headers or arbitrary client strings.
 console.warn(JSON.stringify({event:"roforge_voice_tool_failure",...data.data}));
 return new Response(null,{status:204,headers});
}
