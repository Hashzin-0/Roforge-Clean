import { NextRequest } from "next/server";
import { docsRoblox } from "@/lib/server/documentation-api";
export function GET(request: NextRequest) { return docsRoblox(request); }
