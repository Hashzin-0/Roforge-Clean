import { supabaseBrowser } from "@/lib/supabase/client";

export async function beginDiscordLink(ticket?: string) {
  const { data: { session } } = await supabaseBrowser().auth.getSession();
  if (!session) throw new Error("Entre no Roforge para continuar.");
  const response = await fetch("/api/v1/discord/oauth", {
    method: "POST", cache: "no-store",
    headers: { Authorization: "Bearer " + session.access_token, "Content-Type": "application/json" },
    body: JSON.stringify(ticket ? { ticket } : {})
  });
  const data = await response.json() as { authorizationUrl?: string; error?: string };
  if (!response.ok || !data.authorizationUrl) {
    throw new Error(data.error === "EXPIRED_TICKET" ? "O link expirou. Execute /gui conectar novamente." :
      "Não foi possível iniciar a conexão. Tente novamente.");
  }
  const url = new URL(data.authorizationUrl);
  if (url.origin !== "https://discord.com" || url.pathname !== "/oauth2/authorize") throw new Error("Destino inválido.");
  window.location.assign(url.toString());
}
