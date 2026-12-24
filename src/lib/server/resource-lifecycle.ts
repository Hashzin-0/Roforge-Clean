import {cache} from "react";
import {createClient} from "@supabase/supabase-js";
import {SUPABASE_URL} from "@/lib/supabase/config";
import type {Availability} from "@/lib/resource-lifecycle";
export const releaseOverrides=cache(async():Promise<Map<string,Availability>>=>{
 const key=process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!key)return new Map();
 try{
  const db=createClient(SUPABASE_URL,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await db.from("resource_launches").select("resource_key,availability").limit(5000);
  if(error)return new Map();
  return new Map((data??[]).map(x=>[x.resource_key,x.availability as Availability]));
 }catch{return new Map();}
});
