import { NextRequest } from "next/server";
import { docsSearch } from "@/lib/server/documentation-api";
export function GET(request: NextRequest) { return docsSearch(request); }
