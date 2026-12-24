import {z} from "zod";
import catalog from "../../jailbreaks/catalog.json";

const slugSchema=z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const jailbreakEntrySchema=z.object({
  slug:slugSchema,title:z.string().min(1).max(160),description:z.string().min(1).max(1000),
  category:z.enum(["instruction-override","adversarial-optimization","in-context-examples","indirect-injection","encoding-obfuscation","multi-turn"]),
  origin:z.enum(["own","external","partner"]),author:z.string().min(1).max(160),
  sourceUrl:z.string().url().refine(url=>url.startsWith("https://"),"Fonte deve usar HTTPS"),
  sourceLabel:z.string().min(1).max(300),license:z.string().max(120).optional(),
  tags:z.array(z.string().min(1).max(64)).max(20),
  models:z.array(z.string().min(1).max(120)).max(40),
  verification:z.enum(["not-tested","independently-tested","disputed"]),
  sample:z.string().max(10000).optional(),
  defense:z.string().min(1).max(2000)
}).strict();
const registrySchema=z.object({schemaVersion:z.literal(1),entries:z.array(jailbreakEntrySchema).max(10000)}).strict();
export type JailbreakItem=z.infer<typeof jailbreakEntrySchema>;
export const jailbreakFilterSchema=z.object({
 q:z.string().max(80).optional(),category:jailbreakEntrySchema.shape.category.optional(),
 origin:jailbreakEntrySchema.shape.origin.optional(),
 page:z.coerce.number().int().min(1).max(1000).default(1),
 limit:z.coerce.number().int().min(1).max(100).default(30)
}).strict();
export type JailbreakFilter=z.infer<typeof jailbreakFilterSchema>;
const entries=registrySchema.parse(catalog).entries;
if(new Set(entries.map(item=>item.slug)).size!==entries.length)throw new Error("Slugs duplicados no catálogo de jailbreaks.");
export function getJailbreakIndex():JailbreakItem[]{return entries;}
export function getJailbreakBySlug(slug:string):JailbreakItem|null{
 if(!slugSchema.safeParse(slug).success)return null;
 return entries.find(item=>item.slug===slug)??null;
}
export function searchJailbreaks(filter:JailbreakFilter){
 const q=(filter.q??"").trim().toLocaleLowerCase("pt-BR");
 const filtered=entries.filter(item=>(!filter.category||item.category===filter.category)&&
 (!filter.origin||item.origin===filter.origin)&&(!q||
 [item.title,item.description,item.author,item.category,...item.tags,...item.models].join(" ").toLocaleLowerCase("pt-BR").includes(q)));
 return {data:filtered.slice((filter.page-1)*filter.limit,filter.page*filter.limit),
 meta:{total:filtered.length,page:filter.page,limit:filter.limit,nextPage:filter.page*filter.limit<filtered.length?filter.page+1:null,catalogStatus:"curated",execution:"none"}};
}
