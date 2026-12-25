import {z} from "zod";

export const voiceToolNames=[
 "set_voice_dev_mode","notify_skybox","end_voice_session","navigate_roforge","search_resources","search_community",
 "publish_community_resource","open_community_submission","community_comment","community_react","update_own_profile",
 "inspect_current_page","inspect_editor","editor_create_node","editor_set_property","editor_remove_node",
 "editor_resize_node","set_voice_volume","editor_add_motion","editor_undo","editor_save"
] as const;

export const VoiceDiagnostic=z.object({
 tool:z.enum(voiceToolNames),
 code:z.enum(["AUTH_REQUIRED","ACCESS_DENIED","NOT_FOUND","INVALID_INPUT","RATE_LIMITED","SERVICE_UNAVAILABLE","EDITOR_CONTEXT","TOOL_FAILED"]),
 httpStatus:z.number().int().min(400).max(599).optional(),
 elapsedMs:z.number().int().min(0).max(120_000),
}).strict();
export type VoiceDiagnostic=z.infer<typeof VoiceDiagnostic>;

export function failedVoiceTool(tool:string,outcome:unknown,elapsed:number):VoiceDiagnostic|null{
 if(tool==="set_voice_dev_mode"||tool==="notify_skybox"||!voiceToolNames.some(name=>name===tool))return null;
 if(!outcome||typeof outcome!=="object"||!("error" in outcome)||typeof outcome.error!=="string")return null;
 const status="status" in outcome&&typeof outcome.status==="number"&&Number.isInteger(outcome.status)&&outcome.status>=400&&outcome.status<=599?outcome.status:undefined;
 const msg=outcome.error.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 const code=status===401||/entre com|entre na conta|unauthorized/.test(msg)?"AUTH_REQUIRED"
  :status===403||/permissao|sem acesso|negad[oa]|forbidden/.test(msg)?"ACCESS_DENIED"
  :status===404||/nao encontra|desconhecida|not.?found/.test(msg)?"NOT_FOUND"
  :status===429?"RATE_LIMITED"
  :status!==undefined&&status>=500||/networkerror|failed to fetch|indisponivel/.test(msg)?"SERVICE_UNAVAILABLE"
  :/abra o editor|selecione um/.test(msg)?"EDITOR_CONTEXT"
  :status===400||/invalido|informe|dimensoes/.test(msg)?"INVALID_INPUT":"TOOL_FAILED";
 const parsed=VoiceDiagnostic.safeParse({tool,code,httpStatus:status,elapsedMs:Math.min(120_000,Math.max(0,Math.round(elapsed)))});
 return parsed.success?parsed.data:null;
}
