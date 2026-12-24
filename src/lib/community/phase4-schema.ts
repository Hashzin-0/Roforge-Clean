import {z} from "zod";
import {ResourceKey,DependencyTarget} from "./resource-keys";
export const RelationType=z.enum(["requires","optional","development","incompatible","works_with","similar"]);
export const RelationCreate=z.object({
 source_key:ResourceKey,target_key:DependencyTarget,relation:RelationType,
 version_constraint:z.string().trim().max(80).default(""),notes:z.string().trim().max(800).default(""),
 target_label:z.string().trim().max(140).default(""),
 target_url:z.string().url().startsWith("https://").max(2048).nullable().optional()
}).strict().refine(x=>x.source_key!==x.target_key,{message:"SELF_RELATION"});
export const RelationModerate=z.object({status:z.enum(["approved","rejected"])}).strict();
export const CollectionCreate=z.object({
 slug:z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100),
 title:z.string().trim().min(3).max(120),description:z.string().trim().max(2000).default(""),
 visibility:z.enum(["public","unlisted","private"]).default("private"),
 cover_url:z.string().url().startsWith("https://").max(2048).nullable().optional()
}).strict();
export const CollectionPatch=CollectionCreate.partial().strict().refine(x=>Object.keys(x).length>0);
export const CollectionItem=z.object({resource_key:ResourceKey,position:z.number().int().min(0).max(10000).default(0),notes:z.string().trim().max(500).default("")}).strict();
export const RoadmapStatus=z.enum(["planned","in_progress","completed","canceled"]);
export const RoadmapInput=z.object({
 resource_key:ResourceKey,title:z.string().trim().min(3).max(160),
 description:z.string().trim().max(3000).default(""),status:RoadmapStatus.default("planned"),
 target_version:z.string().trim().max(60).default(""),progress:z.number().int().min(0).max(100).default(0),
 position:z.number().int().min(0).max(10000).default(0),request_thread_id:z.string().uuid().nullable().optional()
}).strict();
export const RoadmapPatch=RoadmapInput.omit({resource_key:true}).partial().strict().refine(x=>Object.keys(x).length>0);
export const FAQInput=z.object({
 resource_key:ResourceKey,question:z.string().trim().min(5).max(250),
 answer:z.string().trim().min(5).max(5000),position:z.number().int().min(0).max(10000).default(0)
}).strict();
export const FAQPatch=FAQInput.omit({resource_key:true}).partial().strict().refine(x=>Object.keys(x).length>0);
export const ShowcaseMedia=z.object({
 name:z.string().trim().min(1).max(100),mediaType:z.enum(["image/png","image/jpeg","video/mp4"]),content:z.string().min(20).max(2_000_000)
}).strict();
export const ShowcaseCreate=z.object({
 primary_resource_key:ResourceKey,title:z.string().trim().min(4).max(140),
 description:z.string().trim().min(15).max(4000),
 demo_url:z.string().url().startsWith("https://").max(2048).nullable().optional(),
 resource_keys:z.array(ResourceKey).min(1).max(8),
 media:z.array(ShowcaseMedia).min(1).max(4)
}).strict().refine(x=>x.resource_keys.includes(x.primary_resource_key),{message:"PRIMARY_NOT_LINKED"});
export const ShowcaseModerate=z.object({status:z.enum(["approved","rejected"])}).strict();
