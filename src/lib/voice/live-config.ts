import {catalogTabHref} from "@/lib/catalog-tabs";
/** Gemini Live wire constants. Never put a long-lived API key in client code. */
export const LIVE_MODEL = "gemini-4-live";
export const LIVE_VOICE = "Charon";
export const LIVE_WS_ENDPOINT = "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained";
export type VoiceState = "idle" | "standby" | "connecting" | "listening" | "thinking" | "speaking" | "error";
export const VOICE_ROUTES = {
  inicio: "/",
  catalogo: "/catalogo",
  skills: catalogTabHref("skills"),
  agentes: catalogTabHref("agents"),
  mcps: catalogTabHref("mcps"),
  plugins: catalogTabHref("plugins"),
  diretrizes: catalogTabHref("directives"),
  vaults: catalogTabHref("vaults"),
  assets: catalogTabHref("assets"),
  comunidade: "/catalogo/comunidade",
  api: catalogTabHref("apis"),
  editor2d: "/engines?tab=interfaces",
  editor: "/engines?tab=editor",
  geracao: "/engines?tab=geracao",
  perfil: "/perfil"
} as const;
export function voiceRoute(section: string): string | null {
  return Object.prototype.hasOwnProperty.call(VOICE_ROUTES, section)
    ? VOICE_ROUTES[section as keyof typeof VOICE_ROUTES] : null;
}
export function voiceStatusLabel(status: VoiceState): string {
  return ({idle:"Iniciar conversa por voz", standby:"Aguardando saudação Gui", connecting:"Conectando ao Gemini Live", listening:"Ouvindo", thinking:"Processando", speaking:"Falando", error:"Erro na conexão"} as const)[status];
}
