// Run with Node 24+ after the catalog_theme migration.
// Default is read-only. Pass --apply to fill legacy NULL themes in Supabase.
// Requires SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) and SUPABASE_SECRET_KEY
// (or SUPABASE_SERVICE_ROLE_KEY). Run server-side only.
import {createClient} from "@supabase/supabase-js";
import {resolveCatalogTheme} from "../src/lib/catalog-themes.ts";

const url=process.env.SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL;
const key=process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY;
if(!url||!key)throw new Error("Missing Supabase server configuration.");
const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
const apply=process.argv.includes("--apply");
let after, examined=0, assigned=0;
const counts=new Map();
for (;;) {
 let query=db.from("community_submissions").select("id,kind,title,description,category,tags")
  .is("catalog_theme",null).order("id",{ascending:true}).limit(100);
 if(after)query=query.gt("id",after);
 const {data,error}=await query;
 if(error)throw new Error("Read failed: "+error.code);
 if(!data.length)break;
 for(const row of data){
  const theme=resolveCatalogTheme(row).id;
  counts.set(theme,(counts.get(theme)??0)+1);
  examined++;
  if(!apply)continue;
  // A concurrent metadata edit assigns a theme itself and must not be overwritten.
  const {data:updated,error:writeError}=await db.from("community_submissions")
   .update({catalog_theme:theme}).eq("id",row.id).is("catalog_theme",null).select("id");
  if(writeError)throw new Error("Write failed: "+writeError.code);
  assigned+=updated?.length??0;
 }
 after=data[data.length-1].id;
}
console.log(JSON.stringify({dryRun:!apply,examined,assigned,counts:Object.fromEntries(counts)}));

