import { createHmac } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

// Routing hint only. A caller can claim any Studio ID, so approval is always explicit.
export function studioLabel(id: string) {
  if (!/^[1-9]\d{0,19}$/.test(id)) throw new Error("INVALID_STUDIO_ID");
  return "Roblox Studio · " + id;
}

export function inboxTopic(id: string) {
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("STUDIO_BRIDGE_UNCONFIGURED");
  return "studio-inbox:" + createHmac("sha256", key).update(studioLabel(id)).digest("hex");
}

export async function linkedStudio(db: SupabaseClient, owner: string) {
  const { data, error } = await db.from("studio_roblox_accounts")
    .select("roblox_user_id").eq("owner_id", owner).maybeSingle();
  if (error) throw error;
  return data ? String(data.roblox_user_id) : null;
}
