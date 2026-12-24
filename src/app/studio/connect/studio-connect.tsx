"use client";

import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useAuthUser } from "@/lib/supabase/use-auth";

export function StudioConnect({ requestId }: { requestId: string }) {
  const { user, loading } = useAuthUser();
  const [details, setDetails] = useState<{ studio_name: string; comparison_code: string; approved: boolean } | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!user) return;
    let active = true;
    void (async () => {
      const { data } = await supabaseBrowser().auth.getSession();
      const response = await fetch("/api/studio/connect?request=" + encodeURIComponent(requestId), {
        headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}` }, cache: "no-store"
      });
      if (!active) return;
      if (!response.ok) { setMessage("Solicitação expirada ou indisponível."); return; }
      setDetails(await response.json());
    })().catch(() => { if (active) setMessage("Falha ao consultar a solicitação."); });
    return () => { active = false; };
  }, [user, requestId]);
  async function signIn() {
    if (!/^[0-9a-f-]{36}$/i.test(requestId)) { setMessage("Solicitação inválida."); return; }
    const next = "/studio/connect?request=" + requestId;
    const { error } = await supabaseBrowser().auth.signInWithOAuth({ provider: "google", options: {
      redirectTo: window.location.origin + "/auth/callback?next=" + encodeURIComponent(next)
    } });
    if (error) setMessage("Não foi possível iniciar o login.");
  }
  async function approve() {
    setBusy(true);
    try {
      const { data } = await supabaseBrowser().auth.getSession();
      const response = await fetch("/api/studio/connect", { method: "POST", headers: {
        "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}`
      }, body: JSON.stringify({ request_id: requestId }) });
      if (!response.ok) throw new Error();
      setDetails(value => value && { ...value, approved: true });
      setMessage("Conectado. Volte ao Roblox Studio.");
    } catch { setMessage("Não foi possível aprovar. Solicite uma nova conexão no Studio."); }
    finally { setBusy(false); }
  }
  return <main className="mx-auto max-w-lg p-8 space-y-4">
    <h1 className="text-2xl font-semibold">Conectar Roforge Studio</h1>
    {loading ? <p>Carregando conta...</p> : !user ? <button onClick={() => void signIn()}>Entrar com Google</button> : <>
      <p>Conta Roforge {user.email}</p>
      {details && <><p>Studio {details.studio_name}</p><p>Confira se o código exibido no Studio é {details.comparison_code}.</p>
        <button disabled={busy || details.approved} onClick={() => void approve()}>{details.approved ? "Conectado" : "Autorizar conexão"}</button></>}
    </>}
    {message && <p role="status">{message}</p>}
  </main>;
}
