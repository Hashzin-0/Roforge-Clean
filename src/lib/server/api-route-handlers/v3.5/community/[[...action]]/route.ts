import {NextRequest} from "next/server";
import {handleCommunity} from "@/lib/server/community-api";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
type P={params:Promise<{action?:string[]}>};
export async function GET(req:NextRequest,{params}:P){return handleCommunity(req,"v3.5",(await params).action??[]);}
export async function POST(req:NextRequest,{params}:P){return handleCommunity(req,"v3.5",(await params).action??[]);}
export async function PATCH(req:NextRequest,{params}:P){return handleCommunity(req,"v3.5",(await params).action??[]);}
export async function PUT(req:NextRequest,{params}:P){return handleCommunity(req,"v3.5",(await params).action??[]);}
export async function DELETE(req:NextRequest,{params}:P){return handleCommunity(req,"v3.5",(await params).action??[]);}
