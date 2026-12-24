import {NextResponse} from "next/server";
import {enginePreview} from "@/lib/resource-lifecycle";
import {releaseOverrides} from "@/lib/server/resource-lifecycle";
export const dynamic="force-dynamic";
export async function GET(){
 const state=await releaseOverrides();
 return NextResponse.json({engines:["editor-jogo","geracao-3d"].map(x=>{
  const preview=enginePreview(x)!;
  return {...preview,availability:state.get("catalog:engine:"+x)??preview.availability,executable:false};
 })},{headers:{"Cache-Control":"no-store"}});
}
