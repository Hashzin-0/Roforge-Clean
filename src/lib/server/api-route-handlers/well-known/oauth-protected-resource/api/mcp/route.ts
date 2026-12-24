import { NextRequest, NextResponse } from "next/server";
import { SUPABASE_URL } from "@/lib/supabase/config";
export function GET(request: NextRequest) {
  return NextResponse.json({resource:request.nextUrl.origin + "/api/mcp",authorization_servers:[SUPABASE_URL+"/auth/v1"],bearer_methods_supported:["header"],resource_name:"Roforge MCP"},{headers:{"Cache-Control":"no-store"}});
}
