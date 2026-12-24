import {NextRequest} from "next/server";
import {handleTeamAdmin} from "@/lib/server/team-admin-api";
export const dynamic="force-dynamic";
export const runtime="nodejs";
export async function GET(req:NextRequest){return handleTeamAdmin(req);}
export async function POST(req:NextRequest){return handleTeamAdmin(req);}
