import { NextRequest } from "next/server";
import { handleStudioBridge } from "@/lib/server/studio-bridge";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function POST(request:NextRequest){return handleStudioBridge(request);}
