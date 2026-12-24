"use server";
import {z} from "zod";
import {prepareSkillBundle} from "@/lib/skill-install-bundle";
const input=z.object({slug:z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(64),platform:z.enum(["codex","claude-code","vscode-copilot","gemini-cli","opencode"]),reviewed:z.boolean()}).strict();
export async function requestSkillInstaller(raw:unknown){
 const parsed=input.safeParse(raw);
 if(!parsed.success)return {status:"error" as const,message:"Seleção inválida."};
 try{return await prepareSkillBundle(parsed.data.slug,parsed.data.platform,parsed.data.reviewed);}
 catch(e){return {status:"error" as const,message:e instanceof Error?e.message:"Falha ao preparar o pacote."};}
}
