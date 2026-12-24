"use client";

import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useAuthUser } from "@/lib/supabase/use-auth";
import { playCatalogFeedback } from "./catalog/catalog-feedback";

type Pending = { id: string; expires_at: string };

export function StudioInbox() {
  const { user } = useAuthUser();
  return user ? <Inbox key={user.id} owner={user.id} email={user.email} /> : null;
}

async function headers(owner: string) {
  const { data: { session } } = await supabaseBrowser().auth.getSession();
  if (session?.user.id !== owner) throw new Error("ACCOUNT_CHANGED");
  return { Authorization: "Bearer " + session.access_token, "Content-Type": "application/json" };
}

function Inbox({ owner, email }: { owner: string; email?: string }) {
  const [requests, setRequests] = useState<Pending[]>([]);
  const [ignored, setIgnored] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const current = requests.find(r => !ignored.includes(r.id));
  useEffect(() => {
    const client = supabaseBrowser();
    let active = true, revision = 0, topic: string | null = null;
    let channel: ReturnType<typeof client.channel> | undefined;
    async function refresh() {
      const version = ++revision;
      try {
        const response = await fetch("/api/studio/connect?pending=1", { headers: await headers(owner), cache: "no-store" });
        if (!response.ok) return;
        const inbox: { topic: string | null; requests: Pending[] } = await response.json();
        if (!active || version !== revision) return;
        setRequests(inbox.requests);
        if (topic === inbox.topic) return;
        topic = inbox.topic;
        if (channel) void client.removeChannel(channel);
        if (topic) channel = client.channel(topic)
          .on("broadcast", { event: "pending" }, refresh)
          .subscribe(status => { if (active && status === "SUBSCRIBED") void refresh(); });
      } catch { /* Recheck when the browser regains focus. */ }
    }
    void refresh();
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.removeEventListener("focus", refresh);
      if (channel) void client.removeChannel(channel);
    };
  }, [owner]);

  useEffect(() => {
    if (!current) return;
    const timer = window.setTimeout(() => setIgnored(ids => [...ids, current.id]), Math.max(0, Date.parse(current.expires_at) - Date.now()));
    return () => window.clearTimeout(timer);
  }, [current]);

  async function approve(id: string) {
    setBusy(true);
    try {
      const response = await fetch("/api/studio/connect", {
        method: "POST", headers: await headers(owner), body: JSON.stringify({ request_id: id })
      });
      if (!response.ok) throw new Error();
      setIgnored(ids => [...ids, id]);
      setMessage("Studio conectado. Volte ao plugin.");
      playCatalogFeedback("open");
    } catch { setMessage("Falha ao conectar. Confira a conta Roblox vinculada e tente novamente."); }
    finally { setBusy(false); }
  }

  if (!current && !message) return null;
  return <aside aria-label="Conexão do Roblox Studio" className="fixed inset-x-3 top-4 z-[10000] mx-auto max-w-md border-l-4 border-orange-500 bg-zinc-950 p-5 text-white shadow-2xl motion-safe:animate-[pulse_0.35s_ease-out_1]">
    {message ? <><p role="status">{message}</p><button onClick={() => setMessage("")}>Fechar</button></> :
      current && <div key={current.id}>
        <strong>Conectar o Studio a {email || "esta conta"}?</strong>
        <p className="my-3">Só confirme se você iniciou o pedido e o plugin mostra <b className="font-mono text-orange-400">{current.id.slice(0, 8).toUpperCase()}</b>.</p>
        <button disabled={busy} className="mr-4 p-2 hover:underline" onClick={() => { setIgnored(ids => [...ids, current.id]); playCatalogFeedback("back"); }}>Ignorar</button>
        <button disabled={busy} className="bg-orange-400 px-4 py-2 font-bold text-black transition hover:bg-orange-300 active:scale-95 disabled:opacity-60" onClick={() => void approve(current.id)}>{busy ? "Conectando…" : "Confirmar conexão"}</button>
      </div>}
  </aside>;
}
