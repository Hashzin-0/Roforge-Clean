import {uploadProfileImage} from "@/lib/server/profile-image-upload";
import {NextRequest} from "next/server";
import {handleAuthorProfile,updateAuthorProfile} from "@/lib/server/author-profile-api";
import {handleCommunity} from "@/lib/server/community-api";
export const runtime="nodejs";
export const dynamic="force-dynamic";
type P={params:Promise<{action?:string[]}>};
const profilePath=(action:string[]|undefined)=>action?.[0]==="profiles"&&action.length===2;
const institutionalWrite=(action:string[]|undefined)=>profilePath(action)&&action?.[1]!=="me";
export async function GET(req:NextRequest,{params}:P){const action=(await params).action??[];return profilePath(action)?handleAuthorProfile(req,action[1]):handleCommunity(req,"v1",action);}
export async function PATCH(req:NextRequest,{params}:P){const action=(await params).action??[];return institutionalWrite(action)?updateAuthorProfile(req,action[1]):handleCommunity(req,"v1",action);}
export async function POST(req:NextRequest,{params}:P){const action=(await params).action??[];return profilePath(action)?uploadProfileImage(req,action[1]):handleCommunity(req,"v1",action);}
export async function PUT(req:NextRequest,{params}:P){return handleCommunity(req,"v1",(await params).action??[]);}
export async function DELETE(req:NextRequest,{params}:P){return handleCommunity(req,"v1",(await params).action??[]);}
