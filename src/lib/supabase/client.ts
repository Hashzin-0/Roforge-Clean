import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./config";

let singleton: SupabaseClient | undefined;

export function supabaseBrowser(): SupabaseClient {
  if (!singleton) singleton = createBrowserClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
  return singleton;
}
