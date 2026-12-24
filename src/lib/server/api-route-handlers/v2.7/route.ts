import {NextResponse} from "next/server";
export const dynamic="force-dynamic";
export function GET(){return NextResponse.json({data:{namespace:"v2.7",domain:"generation3d",availability:"soon",executable:false,documentation:"/api/v1.5/docs/openapi/v2.7",message:"Geração de modelos 3D em breve"}},{headers:{"Cache-Control":"no-store"}});}
