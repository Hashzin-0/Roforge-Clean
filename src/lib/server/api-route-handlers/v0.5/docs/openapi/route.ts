import { NextRequest } from "next/server";
import { docsOpenapiIndex } from "@/lib/server/documentation-api";
export function GET(request: NextRequest) { return docsOpenapiIndex(request); }
