"use client";

import { useEffect, useRef } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabaseBrowser } from "./client";

// Share a single private channel across account widgets.
type Listener = () => void;
const listeners = new Set<Listener>();
let current: { userId: string; channel?: RealtimeChannel } | undefined;
function notify() { for (const listener of listeners) listener(); }
function join(userId: string) {
  if (current?.userId === userId) return;
  const client = supabaseBrowser();
  if (current?.channel) void client.removeChannel(current.channel);
  const subscription: NonNullable<typeof current> = { userId };
  current = subscription;
  void (async () => {
    const { data } = await client.auth.getSession();
    if (current !== subscription || !data.session || data.session.user.id !== userId) return;
    await client.realtime.setAuth(data.session.access_token);
    if (current !== subscription) return;
    subscription.channel = client.channel("roforge-studio-user:" + userId, { config: { private: true } })
      .on("broadcast", { event: "changed" }, notify)
      .subscribe(status => { if (status === "SUBSCRIBED") notify(); });
  })().catch(() => { /* Initial fetch still works if Realtime is unavailable. */ });
}
export function useStudioEvents(userId: string | undefined, onChange: Listener) {
  const callback = useRef(onChange);
  callback.current = onChange;
  useEffect(() => {
    if (!userId) return;
    const listener = () => callback.current();
    listeners.add(listener);
    join(userId);
    return () => {
      listeners.delete(listener);
      if (!listeners.size && current) {
        const channel = current.channel;
        current = undefined;
        if (channel) void supabaseBrowser().removeChannel(channel);
      }
    };
  }, [userId]);
}
