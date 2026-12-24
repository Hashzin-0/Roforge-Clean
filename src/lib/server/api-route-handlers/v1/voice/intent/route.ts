import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "@/lib/supabase/config";
import { classifyVoiceIntent } from "@/lib/server/voice-intent";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { readBoundedJson } from "@/lib/server/request-guard";
const headers = {"Cache-Control":"no-store"};
const input = z.object({text:z.string().min(1).max(2000), context:z.string().max(2000).optional()}).strict();
const fail = (error:string,status:number) => NextResponse.json({error},{status,headers});
export async function POST(request:NextRequest) {
  const bearer=request.headers.get("authorization")?.match(/^Bearer ([A-Za-z0-9._-]{20,4096})$/i)?.[1];
  if(!bearer)return fail("UNAUTHORIZED",401);
  const db=createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error}=await db.auth.getUser(bearer);
  if(error||!user)return fail("UNAUTHORIZED",401);
  if(!checkRateLimit("voice-intent:"+user.id,60,60000).allowed)return fail("RATE_LIMITED",429);
  const body=await readBoundedJson(request,8192);
  if(!body.ok)return body.response;
  const parsed=input.safeParse(body.data);
  if(!parsed.success)return fail("INVALID_INPUT",400);
  try {
    const intent=await classifyVoiceIntent(parsed.data.text,parsed.data.context??null);
    return NextResponse.json({intent},{headers});
  }catch{return fail("INTENT_UNAVAILABLE",503);}
}
