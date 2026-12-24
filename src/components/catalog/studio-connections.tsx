"use client";
import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useStudioEvents } from "@/lib/supabase/use-studio-events";
import { useAuthUser } from "@/lib/supabase/use-auth";

type Session = { id: string; studio_name: string; online: boolean; last_seen_at: string };
export function StudioConnections() {
  const { user } = useAuthUser();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [message, setMessage] = useState("");
  const [help, setHelp] = useState(false);
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(async () => {
    if (!user) { setSessions([]); return; }
    try {
      const { data } = await supabaseBrowser().auth.getSession();
      if (!data.session) return;
      const response = await fetch("/api/studio/connections", {
        headers: { Authorization: "Bearer " + data.session.access_token }, cache: "no-store"
      });
      if (!response.ok) throw new Error();
      const body = await response.json() as { sessions: Session[] };
      setSessions(body.sessions); setMessage("");
    } catch { setMessage("Não foi possível atualizar os vínculos do Studio."); }
  }, [user]);
  useEffect(() => { void refresh(); }, [refresh]);
  useStudioEvents(user?.id, () => { void refresh(); });
  async function disconnect(id: string) {
    setBusy(true);
    try {
      const { data } = await supabaseBrowser().auth.getSession();
      if (!data.session) throw new Error();
      const response = await fetch("/api/studio/connections?id=" + encodeURIComponent(id), {
        method: "DELETE", headers: { Authorization: "Bearer " + data.session.access_token }
      });
      if (!response.ok) throw new Error();
      await refresh();
    } catch { setMessage("Não foi possível desconectar esta sessão."); }
    finally { setBusy(false); }
  }
  if (!user) return null;
  return <section className="roblox-oauth" aria-label="Conexões do Roblox Studio">
    <div className="roblox-oauth-copy">
      <h2>Roforge Studio</h2>
      <p>{sessions.length ? "Sessões vinculadas à sua conta." : "Nenhuma sessão Studio vinculada."}</p>
      {sessions.map(session => <div key={session.id} className="roblox-oauth-profile">
        <span>{session.studio_name} · Última atividade {new Date(session.last_seen_at).toLocaleString("pt-BR")}</span>{" "}
        <button type="button" disabled={busy} onClick={() => void disconnect(session.id)}>Desconectar</button>
      </div>)}
      {help && <p>Vincule a mesma conta Roblox usada no Studio. Clique em “Conectar conta Roforge” no plugin e volte a esta aba. Confirme apenas se os oito caracteres coincidirem.</p>}
      {message && <p role="status">{message}</p>}
    </div>
    <button type="button" className="roblox-oauth-button" onClick={() => setHelp(value => !value)} aria-expanded={help}>
      {help ? "Fechar instruções" : "Conectar Studio"}
    </button>
  </section>;
}
