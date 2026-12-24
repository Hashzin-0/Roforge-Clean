import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/supabase/config";

// Topics contain a SHA-256 digest of a random capability. Broadcasts carry only
// invalidations; the Studio API still authenticates every data read and write.
export function studioRealtime(topic: string) {
  if (!/^roforge-(studio|pair|oauth):[a-f0-9]{64}$/.test(topic)) throw new Error("INVALID_REALTIME_TOPIC");
  const url = new URL(SUPABASE_URL);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname)))
    throw new Error("INVALID_REALTIME_ORIGIN");
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  url.pathname = "/realtime/v1/websocket";
  url.search = "";
  url.searchParams.set("apikey", SUPABASE_PUBLISHABLE_KEY);
  url.searchParams.set("vsn", "1.0.0");
  return { url: url.toString(), topic };
}
