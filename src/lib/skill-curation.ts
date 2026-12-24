import {readFile} from "node:fs/promises";
import {join} from "node:path";
import {z} from "zod";

const externalUrl=z.string().url().refine(url=>{try{const parsed=new URL(url);return parsed.protocol==="https:"&&["devforum.roblox.com","create.roblox.com","github.com"].includes(parsed.hostname);}catch{return false;}}, "Fonte externa não permitida");
const source=z.object({
 id:z.string().regex(/^[RV]\d{2}$/),title:z.string().min(2).max(160),author:z.string().min(1).max(160),
 sourceUrl:externalUrl.nullable(),mediaType:z.enum(["portfolio","image","video","documentation","concept"]),
 studyFocus:z.string().min(5).max(1000),sourceStatus:z.string().min(1).max(80),
 permissionStatus:z.literal("redistribution-not-verified"),reusePolicy:z.literal("external-reference-only")
}).strict();
const referenceFile=z.object({schemaVersion:z.literal("1.0"),skill:z.string(),curatedAt:z.string(),entries:z.array(source).max(100)}).strict();
const result=z.object({id:z.string().min(1),skill:z.string().min(1),title:z.string().min(1),sourceUrl:externalUrl,createdAt:z.string(),skillVersion:z.string(),permissionStatus:z.literal("approved")}).strict();
const resultFile=z.object({schemaVersion:z.literal("1.0"),results:z.array(result).max(200)}).strict();
export type CuratedSkillReference=z.infer<typeof source>;
export type SkillShowcaseResult=z.infer<typeof result>;
export async function loadSkillCuration(slug:string,skillRoot:string):Promise<{references:CuratedSkillReference[];showcaseResults:SkillShowcaseResult[]}>{
 const references=referenceFile.parse(JSON.parse(await readFile(join(skillRoot,"references","curated-references.json"),"utf8")));
 if(references.skill!==slug)throw new Error("Curadoria associada à Skill incorreta.");
 const showcase=resultFile.parse(JSON.parse(await readFile(join(process.cwd(),"showcase","skills","results.json"),"utf8")));
 return {references:references.entries,showcaseResults:showcase.results.filter(entry=>entry.skill===slug&&entry.permissionStatus==="approved")};
}
