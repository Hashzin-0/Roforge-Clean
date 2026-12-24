"use client";

import { useEffect, useRef, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { beginDiscordLink } from "@/lib/discord-link-browser";

export function DiscordConnectPage() {
  const [ticket, setTicket] = useState("");
  const [needsLogin, setNeedsLogin] = useState(false);
  const [message, setMessage] = useState("Verificando sua sessão Roforge…");
  const [retry, setRetry] = useState(false);
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const params = new URLSearchParams(window.location.search);
    const value = params.get("ticket") ?? "";
    if (!/^[A-Za-z0-9_-]{43}$/.test(value)) {
      setMessage("Link inválido. Execute /gui conectar no Discord.");
      return;
    }
    setTicket(value);
    if (params.has("error")) {
      setMessage("A autorização não foi concluída. Confira se está usando a mesma conta Discord e tente novamente.");
      setRetry(true);
      return;
    }
    void (async () => {
      try {
        const { data: { session } } = await supabaseBrowser().auth.getSession();
        if (!session) {
          setNeedsLogin(true);
          setMessage("Entre no Roforge para continuar. Você voltará aqui automaticamente.");
          return;
        }
        await beginDiscordLink(value);
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Falha na conexão.");
        setRetry(true);
      }
    })();
  }, []);
  const login = async () => {
    const next = "/discord/conectar?ticket=" + ticket;
    const callback = new URL("/auth/callback", window.location.origin);
    callback.searchParams.set("next", next);
    const { error } = await supabaseBrowser().auth.signInWithOAuth({
      provider: "google", options: { redirectTo: callback.toString() }
    });
    if (error) setMessage("Não foi possível iniciar o login. Tente novamente.");
  };
  const reconnect = async () => {
    setRetry(false);
    setMessage("Abrindo autorização do Discord…");
    try { await beginDiscordLink(ticket); }
    catch (error) {
      setMessage(error instanceof Error ? error.message : "Falha na conexão.");
      setRetry(true);
    }
  };
  return <main className="mx-auto max-w-lg p-6">
    <h1>Conectar Discord ao Roforge</h1>
    <p role="status">{message}</p>
    {needsLogin && <button type="button" onClick={() => void login()}>Entrar com Google</button>}
    {retry && <button type="button" onClick={() => void reconnect()}>Tentar novamente</button>}
    <p>Após autorizar, você volta ao Discord.</p>
  </main>;
}
