import type {SupabaseClient} from "@supabase/supabase-js";
import {ResourceKey, resourceNamespace, resourceUrl, type Resource} from "./resource-keys";
import {z} from "zod";

export type PreparedCommunitySuggestion = Resource & {shared_tags:string[];reason:string};

const rowSchema = z.object({
 id: z.string().uuid(), owner_id: z.string().uuid(), kind: z.string(), title: z.string(),
 description: z.string(), category: z.string(), tags: z.array(z.string()), version: z.string(),
 source_url: z.string().nullable(), shared_tags: z.array(z.string()).min(1),
});

/** Only reads existing ranked records. No catalog scan or request-path ranking. */
export async function readPreparedCommunitySuggestions(db:SupabaseClient,key:string):Promise<PreparedCommunitySuggestion[]> {
 if(!key.startsWith("community:")||!ResourceKey.safeParse(key).success)return [];
 const {data,error}=await db.rpc("catalog_related_community_suggestions",{p_source_id:key.slice("community:".length)});
 if(error)return [];
 const parsed=z.array(rowSchema).safeParse(data);
 if(!parsed.success)return [];
 return parsed.data.map(({id,...item})=>{
  const key="community:"+id;
  return {...item,key,url:resourceUrl(key)+"?namespace="+resourceNamespace(item.kind),
   reason:"Tags em comum: "+item.shared_tags.slice(0,3).join(", ")};
 });
}
