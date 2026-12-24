import {NextRequest} from "next/server";
import {handleReleases} from "@/lib/server/resource-releases-api";
export const dynamic="force-dynamic";
export const runtime="nodejs";
export async function POST(req:NextRequest){return handleReleases(req);}
