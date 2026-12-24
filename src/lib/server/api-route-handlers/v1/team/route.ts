import {NextRequest} from "next/server";
import {handleTeamPublic} from "@/lib/server/team-public-api";
export const dynamic="force-dynamic";
export const runtime="nodejs";
export async function GET(req:NextRequest){return handleTeamPublic(req);}
export async function POST(req:NextRequest){return handleTeamPublic(req);}
