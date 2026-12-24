import { NextRequest } from "next/server";
import { docsHome } from "@/lib/server/documentation-api";
export function GET(request: NextRequest) { return docsHome(request); }
