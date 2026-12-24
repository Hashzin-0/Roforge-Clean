import {NextResponse} from "next/server";
export const dynamic="force-dynamic";
export function GET(){return NextResponse.json({data:{namespace:"v2.2",domain:"editor3d",availability:"available",executable:true,documentation:"/api/v0.5/docs/openapi/v2.2"}},{headers:{"Cache-Control":"no-store"}});}
