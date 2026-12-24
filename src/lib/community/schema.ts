import { z } from "zod";
import {Availability} from "@/lib/resource-lifecycle";
export const Kind = z.enum(["skill","agent","mcp","api","diretriz","vault","asset","plugin","template","script"]);
export const FileInput = z.object({
 path:z.string().min(1).max(300).regex(/^[a-zA-Z0-9_./ ()-]+$/).refine(p=>!p.startsWith("/")&&!p.split("/").some(s=>s==="."||s===".."||!s)),
 content:z.string().max(2_000_000), encoding:z.literal("base64").optional(),
 mediaType:z.string().max(100).optional()
}).strict();
export const SubmissionInput = z.object({
 kind:Kind, title:z.string().trim().min(3).max(120), description:z.string().trim().min(10).max(4000),
 category:z.string().trim().min(1).max(80).default("Geral"),
 version:z.string().trim().min(1).max(40).default("1.0.0"),
 license:z.string().trim().min(1).max(100).default("unspecified"),
 source_url:z.string().url().startsWith("https://").max(2048).nullable().optional(),
 tags:z.array(z.string().trim().min(1).max(40)).max(12).default([]),
 support_status:z.enum(["active","limited","paused","discontinued","one_off","unspecified"]).default("unspecified"),
 availability:Availability.default("available"),
 files:z.array(FileInput).max(40).default([]),
 endpoint_url:z.string().url().max(2048).optional()
}).strict().refine(v=>(v.files.length>0)!==Boolean(v.endpoint_url)&&(v.kind==="mcp"||!v.endpoint_url),{message:"Envie arquivos ou uma URL MCP."});
export const UpdateSubmissionInput=z.object({
 title:z.string().trim().min(3).max(120).optional(),description:z.string().trim().min(10).max(4000).optional(),
 category:z.string().trim().min(1).max(80).optional(),source_url:z.string().url().startsWith("https://").max(2048).nullable().optional(),
 tags:z.array(z.string().trim().min(1).max(40)).max(12).optional(),
 availability:Availability.optional()
}).strict().refine(v=>Object.keys(v).length>0);
export const ReactionInput=z.object({submission_id:z.string().uuid(),kind:z.enum(["star","hype"])}).strict();
export const CommentInput=z.object({submission_id:z.string().uuid(),body:z.string().trim().min(2).max(3000),sentiment:z.enum(["positive","negative","neutral"]).default("neutral")}).strict();
export const EvidenceInput=z.object({name:z.string().max(80),mediaType:z.enum(["image/png","image/jpeg","video/mp4"]),content:z.string().min(20).max(2_000_000)}).strict();
export const ReviewInput=z.object({
 submission_id:z.string().uuid(),rating:z.enum(["excellent","good","regular","bad","terrible"]),
 task_description:z.string().trim().min(10).max(2000), commentary:z.string().trim().min(10).max(4000),
 before:EvidenceInput,after:EvidenceInput
}).strict();
export const ProfileInput=z.object({
 username:z.string().regex(/^[a-z0-9][a-z0-9-]{2,31}$/).optional(),
 display_name:z.string().trim().min(1).max(100).optional(),
 bio:z.string().max(1600).optional(),
 banner_url:z.string().url().startsWith("https://").max(2048).nullable().optional(),
 links:z.array(z.object({label:z.string().min(1).max(40),url:z.string().url().startsWith("https://").max(2048)}).strict()).max(8).optional()
}).strict().refine(v=>Object.keys(v).length>0);
export const RatingPoints={excellent:100,good:80,regular:50,bad:25,terrible:0} as const;
export function efficacyLabel(score:number,reviewCount:number){return reviewCount===0?"Não avaliado":score>=80?"Excelente":"Ruim";}
export function communityApproved(score:number,reviewCount:number){return reviewCount>=5&&score>=80;}
export const ASSET_KINDS=["asset"] as const;

export const SupportStatus=z.enum(["active","limited","paused","discontinued","one_off","unspecified"]);
export const SupportStatusInput=z.object({status:SupportStatus}).strict();
export const CommentSentimentInput=z.enum(["positive","negative","neutral"]);
export const FollowInput=z.object({categories:z.array(Kind).max(10).default([])}).strict();
export const WatchInput=z.object({
 submission_id:z.string().uuid(),
 on_release:z.boolean().default(true),
 on_security:z.boolean().default(true),
 on_support:z.boolean().default(true),
 on_discussion:z.boolean().default(false),
 on_request:z.boolean().default(false)
}).strict();
export const ThreadInput=z.object({
 submission_id:z.string().uuid(),kind:z.enum(["discussion","request"]),
 title:z.string().trim().min(5).max(160),body:z.string().trim().min(10).max(5000)
}).strict();
export const ThreadStatusInput=z.object({status:z.enum(["open","closed","unseen","seen","analyzing","in_progress","completed","rejected","duplicate"])}).strict();
export const ThreadReplyInput=z.object({thread_id:z.string().uuid(),body:z.string().trim().min(2).max(3000)}).strict();
export const VersionUploadInput=z.object({
 submission_id:z.string().uuid(),version:z.string().trim().min(1).max(40),
 changelog:z.string().trim().min(10).max(4000),
 files:z.array(FileInput).max(40).default([]),
 endpoint_url:z.string().url().max(2048).optional()
}).strict().refine(v=>(v.files.length>0)!==Boolean(v.endpoint_url),{message:"Envie arquivos ou uma URL MCP."});
export function requestGroup(status:string):"pendentes"|"andamento"|"finalizados"{
 return status==="unseen"||status==="seen"?"pendentes":status==="analyzing"||status==="in_progress"?"andamento":"finalizados";
}
export function reviewPolarity(score:number):"positive"|"neutral"|"negative"{
 return score>=80?"positive":score<=25?"negative":"neutral";
}
