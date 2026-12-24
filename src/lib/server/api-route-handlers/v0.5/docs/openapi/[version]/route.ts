import { NextRequest } from "next/server";
import { docsOpenapi } from "@/lib/server/documentation-api";
export async function GET(request: NextRequest, { params }: { params: Promise<{version: string}> }) { return docsOpenapi(request, (await params).version); }
