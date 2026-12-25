export type VoiceDevMode="normal"|"medium"|"max";
export const VOICE_DEV_KEY="roforge.voice.dev-mode";
export const DEV_MODE_TOOL="set_voice_dev_mode";
export const NOTIFY_SKYBOX_TOOL="notify_skybox";
export const DEV_PROGRESS_MS=7_000;
const DEV_LONG_MS=8_000;
const MEDIUM_AUDIO_LIMIT=320_000; // At most 5 seconds of base64-encoded 24 kHz mono PCM.
const MUTATIONS=new Set([
 "publish_community_resource","community_comment","community_react","update_own_profile",
 "editor_create_node","editor_set_property","editor_remove_node","editor_resize_node","editor_add_motion","editor_undo","editor_save"
]);

export function voiceDevMode(value:unknown):VoiceDevMode|null{
 return value==="normal"||value==="medium"||value==="max"?value:null;
}

export function parseVoiceDevCommand(value:string):VoiceDevMode|null{
 const normalized=value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim()
  .replace(/^(?:(?:oi|ei|hey|ola)\s+)?gui[,\s:]+/,"")
  .replace(/[.!?]+$/,"").trim();
 // An entire, explicit command, not a mention in an unrelated utterance.
 if(!/^(?:\/?dev|modo dev|ative (?:o )?modo dev|ativar (?:o )?modo dev)\s+(medium|medio|max|maximo|off|normal|desligado)$/.test(normalized))return null;
 if(/\s(?:medium|medio)$/.test(normalized))return "medium";
 if(/\s(?:max|maximo)$/.test(normalized))return "max";
 return "normal";
}

export function voiceThinkingLevel(mode:VoiceDevMode){
 return mode==="max"?"HIGH":mode==="medium"?"MEDIUM":"MINIMAL";
}

export function voiceDevInstruction(mode:VoiceDevMode){
 const base=" O modo /dev é um comando do usuário. Só aceite mudanças explícitas. Não há permissões extras, nem operações além das ferramentas declaradas. ";
 if(mode==="max")return base+"Modo Dev Max ativo. Execute o pedido usando as ferramentas, sem narrar, agradecer ou emitir áudio. Não anuncie a conclusão; o aplicativo fala uma única palavra quando houver conclusão longa confirmada. Se faltar uma confirmação, não execute nem presuma a autorização.";
 if(mode==="medium")return base+"Modo Dev Medium ativo. Execute primeiro, sem narrar etapas. Use frases de poucos segundos, no máximo um aviso se houver demora real, e uma conclusão breve somente se útil. Não repita o pedido nem diga que concluiu se a ferramenta falhou.";
 return base+"Modo normal ativo.";
}

export function liveInteractionDone(content:{interactionStatus?:string;turnComplete?:boolean}|undefined){
 return content?.interactionStatus==="IDLE"||!!content?.turnComplete&&content.interactionStatus!=="IN_PROGRESS";
}

export type VoiceDevTurn={
 started:number;
 workMs:number;
 successes:number;
 mutations:Set<string>;
 failed:boolean;
 failureReason?:string;
 audio:string[];
 audioSize:number;
 audioOverflow:boolean;
 gaveProgress:boolean;
};
export function createVoiceDevTurn(started:number):VoiceDevTurn{
 return {started,workMs:0,successes:0,mutations:new Set(),failed:false,audio:[],audioSize:0,audioOverflow:false,gaveProgress:false};
}
export function recordVoiceDevTool(turn:VoiceDevTurn,name:string,result:unknown,elapsed:number,id?:string){
 if(name===DEV_MODE_TOOL||name===NOTIFY_SKYBOX_TOOL||name==="end_voice_session")return;
 turn.workMs+=Math.max(0,elapsed);
 if(typeof result!=="object"||result===null||!("ok" in result)||result.ok!==true||"error" in result){
  turn.failed=true;turn.failureReason??=voiceFailureReason(result);return;
 }
 turn.successes++;
 if(MUTATIONS.has(name))turn.mutations.add(id??"operation:"+turn.successes);
}
export function shouldConfirmDevCompletion(turn:VoiceDevTurn,now:number){
 return !turn.failed&&turn.successes>0&&(turn.mutations.size>=3||(now-turn.started>=DEV_LONG_MS&&turn.workMs>=1_000));
}

export function bufferDevSpeech(turn:VoiceDevTurn,pcm:string){
 if(turn.audioOverflow)return;
 if(turn.audioSize+pcm.length>MEDIUM_AUDIO_LIMIT){turn.audio=[];turn.audioSize=0;turn.audioOverflow=true;return;}
 turn.audio.push(pcm);turn.audioSize+=pcm.length;
}
export function drainDevSpeech(turn:VoiceDevTurn){
 const audio=turn.audioOverflow?[]:turn.audio;
 turn.audio=[];turn.audioSize=0;turn.audioOverflow=false;
 return audio;
}

export const VOICE_DEV_PING_KEY="roforge.voice.dev-ping";
export type VoicePing="success"|"working"|"failure";

export function readVoiceDevCommand(value:string):{mode:VoiceDevMode;ping:boolean}|null{
 const withPing=/\s+(?:(?:com\s+)?ping)[.!?]*\s*$/i.test(value);
 const mode=parseVoiceDevCommand(withPing?value.replace(/\s+(?:(?:com\s+)?ping)[.!?]*\s*$/i,""):value);
 return mode?{mode,ping:mode!=="normal"&&withPing}:null;
}

export function parseVoicePingInquiry(value:string):"status"|"reason"|null{
 const normalized=value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim()
  .replace(/^(?:(?:oi|ei|hey|ola)\s+)?gui[,\s:]+/,"").replace(/[.!?]+$/,"").trim();
 if(/^(?:status|qual o status|como ta|como esta|como esta o andamento|qual o andamento|ainda esta em andamento|ta fazendo ainda|ja terminou|ja acabou|ja fez|deu certo|terminou|acabou|esta pronto|ta pronto)$/.test(normalized))return "status";
 if(/^(?:por que|porque|por que falhou|porque falhou|por que nao deu certo|porque nao deu certo|qual foi o erro|qual o erro|qual foi o motivo|me diga o motivo|explique o erro)$/.test(normalized))return "reason";
 return null;
}

export function voiceFailureReason(result:unknown){
 const general="Não consegui concluir essa ação. Tente de novo ou confira o pedido.";
 if(typeof result!=="object"||result===null)return general;
 const entry=result as Record<string,unknown>;
 const reason=typeof entry.error==="string"?entry.error.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase():"";
 // Classify trusted operational signals; the original error is never displayed.
 if(entry.status===401||/entre com|entre na conta|unauthorized|faca login/.test(reason))return "Entre na sua conta para continuar.";
 if(entry.status===403||/permissao|negad[oa]|forbidden|sem acesso/.test(reason))return "Você não tem permissão para esta ação. Confira o acesso à conta ou ao recurso.";
 if(entry.status===404||/nao encontra|not.?found|desconhecida/.test(reason))return "Não encontrei o recurso. Confira se você escolheu o item certo.";
 if(entry.status===429||/rate.limit|muitas solicitacoes/.test(reason))return "O serviço recebeu muitos pedidos. Espere um pouco e tente novamente.";
 if(entry.status===502||entry.status===503||entry.status===504||/falha de conexao|failed to fetch|networkerror|indisponivel/.test(reason))return "O serviço ficou indisponível. Tente novamente daqui a pouco.";
 if(/abra o editor|selecione um|nao aceita essa classe/.test(reason))return "Abra o editor e selecione um elemento compatível antes de tentar de novo.";
 if(/nao (?:esta )?disponivel|nao permitida|ferramenta nao autorizada/.test(reason))return "Essa ação não está disponível nesta ferramenta.";
 if(/invalido|invalid|informe|parametro|dimensoes|obrigatorio/.test(reason)||entry.status===400)return "Faltou um dado ou algum valor não é válido. Confira o pedido e tente de novo.";
 return general;
}
