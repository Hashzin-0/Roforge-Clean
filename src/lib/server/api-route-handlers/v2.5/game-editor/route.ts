import {NextResponse} from "next/server";
import {enginePreview} from "@/lib/resource-lifecycle";
export const dynamic="force-dynamic";
export const runtime="nodejs";
const body=(slug:"editor-jogo"|"geracao-3d")=>{
 const item=enginePreview(slug)!;
 return NextResponse.json({engine:item.slug,title:item.title,availability:item.availability,executable:false,
  message:slug==="editor-jogo"?"Editor de parâmetros dentro do jogo Roblox em desenvolvimento. Nenhuma configuração será aplicada ainda.":"Geração de modelos 3D em breve. Nenhum modelo será gerado ainda.",
  documentation:"/engines/"+slug}, {status:501,headers:{"Cache-Control":"no-store"}});
};
export function GET(){return body("editor-jogo");}
export function POST(){return body("editor-jogo");}
