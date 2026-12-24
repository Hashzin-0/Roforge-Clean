import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "@/lib/supabase/config";

/** Restrict verified identities. Shared IP addresses cannot identify an individual user. */
export async function middleware(request: NextRequest) {
  const bearer = (request.headers.get("authorization") ?? "").match(/^Bearer ([-_A-Za-z0-9.]+)$/i)?.[1];
  const hasSession = request.cookies.getAll().some(c => c.name.startsWith("sb-") && c.name.includes("-auth-token"));
  if (!bearer && !hasSession) return NextResponse.next();
  let response = NextResponse.next({request});
  const client = bearer
    ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
        global:{headers:{Authorization:"Bearer "+bearer}},
        auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}
      })
    : createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
        cookies:{
          getAll:()=>request.cookies.getAll(),
          setAll:changes=>{
            changes.forEach(({name,value})=>request.cookies.set(name,value));
            response=NextResponse.next({request});
            changes.forEach(({name,value,options})=>response.cookies.set(name,value,options));
          }
        }
      });
  try {
    const {data:{user}} = await client.auth.getUser(bearer);
    if (!user) return response;
    const {data:state,error} = await client.from("security_account_state")
      .select("permanently_banned,banned_until,malware_lock_case_id").eq("user_id",user.id).maybeSingle();
    if (error) return new NextResponse(null,{status:503,headers:{"Cache-Control":"no-store"}});
    if (state && (state.permanently_banned || state.malware_lock_case_id ||
        state.banned_until && Date.parse(state.banned_until)>Date.now()))
      return new NextResponse("Not Found",{status:404,headers:{"Cache-Control":"no-store"}});
    return response;
  } catch {
    return new NextResponse(null,{status:503,headers:{"Cache-Control":"no-store"}});
  }
}
export const config = { matcher:["/((?!_next/static|_next/image|favicon.ico).*)"] };
