import {NextResponse} from "next/server";
export const dynamic="force-dynamic";
export function GET(){return NextResponse.json({data:{namespace:"v2.5",domain:"editor-jogo",availability:"development",executable:false,documentation:"/api/v1.5/docs/openapi/v2.5",message:"Editor de parâmetros dentro do jogo em desenvolvimento"}},{headers:{"Cache-Control":"no-store"}});}
