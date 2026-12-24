import {NextRequest} from "next/server";
import {engineConvert} from "@/lib/server/ui-conversion-api";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function POST(request:NextRequest){return engineConvert(request,"dimensional");}
