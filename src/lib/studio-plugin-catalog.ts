import {z} from "zod";
import registry from "../../plugins/catalog.json";
import type {CatalogItem} from "./catalog";

const slug=z.string().max(90).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const hash=z.string().regex(/^[a-f0-9]{64}$/);
const text=z.string().trim().min(1).max(750);
const https=z.string().url().refine(value=>{
 if(!URL.canParse(value))return false;
 const parsed=new URL(value);
 return parsed.protocol==="https:"&&!parsed.username&&!parsed.password;
});
const entry=z.object({
 slug,title:text,description:text,category:text,tags:z.array(text).max(24),origin:z.enum(["own","external","partner"]),
 platform:z.literal("Roblox Studio"),version:z.string().max(40).regex(/^\d+\.\d+\.\d+(?:-[A-Za-z0-9.-]+)?$/),
 author:text,authorUrl:https,license:z.enum(["MIT","Apache-2.0","BSD-2-Clause","BSD-3-Clause","CC0-1.0"]),
 licenseUrl:https,sourceUrl:https,releaseUrl:https,revision:z.string().regex(/^[a-f0-9]{40}$/),
 permissions:z.array(text).min(1).max(12),notes:z.array(text).min(1).max(12),review:z.literal("static-only"),
 package:z.object({bytes:z.number().int().positive().max(4_000_000),sha256:hash,licenseSha256:hash}).strict(),
 artifact:z.object({file:z.string().max(120).regex(/^[A-Za-z0-9_-][A-Za-z0-9_.-]*\.rbxmx$/),bytes:z.number().int().positive().max(4_000_000),sha256:hash}).strict(),
}).strict().superRefine((value,ctx)=>{
 if(!URL.canParse(value.sourceUrl))return;
 const path=new URL(value.sourceUrl).pathname.split("/");
 if(!path.includes(value.revision))ctx.addIssue({code:"custom",path:["sourceUrl"],message:"A fonte deve conter a revisão imutável informada."});
});
type ReviewedPlugin=z.infer<typeof entry>;
export type StudioPluginCard=Omit<CatalogItem,"kind">&{
 kind:"plugin";
 version:string;
 license:string;
 licenseUrl:string;
 sha256:string;
 sizeBytes:number;
 releaseUrl:string;
 permissions:string[];
 notes:string[];
 review:"static-only";
};

export function parseStudioPluginRegistry(records:unknown):ReviewedPlugin[]{
 const parsed=z.array(entry).parse(records);
 if(new Set(parsed.map(item=>item.slug)).size!==parsed.length)throw new Error("Slug de plugin Studio duplicado.");
 return parsed;
}
export function studioPluginZipHref(item:{slug:string;version:string}):string{
 return "/downloads/studio-plugins/"+encodeURIComponent(item.slug+"-"+item.version)+".zip";
}
export function getStudioPluginCards():StudioPluginCard[]{
 return parseStudioPluginRegistry(registry).map(item=>({
  slug:item.slug,title:item.title,description:item.description,category:item.category,tags:item.tags,
  origin:item.origin,author:item.author,authorUrl:item.authorUrl,kind:"plugin",
  version:item.version,license:item.license,licenseUrl:item.licenseUrl,
  sha256:item.package.sha256,sizeBytes:item.package.bytes,sourceUrl:item.sourceUrl,
  sourceLabel:"Código-fonte na versão revisada",downloadUrl:studioPluginZipHref(item),releaseUrl:item.releaseUrl,
  permissions:item.permissions,notes:item.notes,review:item.review,
 }));
}
