import {z} from "zod";
import {highestCommunityHype,type GroupedShelfKind} from "@/lib/catalog-carousel-groups";
import type {ShelfPreview} from "@/lib/catalog-shelf-pagination";

const approvedRow=z.object({
 id:z.string().uuid(),title:z.string(),description:z.string(),category:z.string(),status:z.literal("approved"),
 tags:z.array(z.string()).optional(),source_url:z.string().nullish(),audit_status:z.string().optional(),
 availability:z.enum(["available","development","soon"]).optional(),
 author:z.object({display_name:z.string(),username:z.string(),avatar_url:z.string().nullish()}).nullish(),
 metrics:z.object({hypes:z.number().int().nonnegative(),review_count:z.number().optional(),efficacy:z.number().optional(),
  positive_reviews:z.number().optional(),negative_reviews:z.number().optional()}),
});
export async function getReferenceHype(kind:GroupedShelfKind,signal:AbortSignal,term:string):Promise<ShelfPreview[]>{
 const namespace=kind==="assets"?"v3.5":"v3";
 const params=new URLSearchParams({kind:kind==="assets"?"asset":"skill",limit:"12",q:term});
 const response=await fetch("/api/"+namespace+"/community/rankings?"+params,{cache:"no-store",signal});
 if(!response.ok)throw Error("Ranking indisponível");
 const {results}=z.object({results:z.array(z.unknown())}).parse(await response.json());
 const approved=results.flatMap(result=>{const row=approvedRow.safeParse(result);return row.success?[row.data]:[];});
 return highestCommunityHype(approved).map(x=>({
  href:"/catalogo/comunidade/"+encodeURIComponent(x.id)+"?namespace="+namespace,
  title:x.title,description:x.description,category:x.category,tags:x.tags,origin:"community",
  author:x.author?.display_name,avatarUrl:x.author?.avatar_url??undefined,
  authorUrl:x.author?"/perfil/"+encodeURIComponent(x.author.username):undefined,
  sourceUrl:x.source_url??undefined,availability:x.availability??"available",auditStatus:x.audit_status,
  resourceKey:"community:"+x.id,submissionId:x.id,metrics:x.metrics,
 }));
}
