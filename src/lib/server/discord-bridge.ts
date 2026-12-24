import { createHash, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "@/lib/supabase/config";
export const digest=(value:string)=>createHash("sha256").update(value).digest("hex");
export function bridgeAuthorized(header:string|null,secret:string|undefined) {
  const token=header?.match(/^Bearer (.+)$/i)?.[1];
  if(!secret||secret.length<32||!token)return false;
  return timingSafeEqual(Buffer.from(digest(token),"hex"),Buffer.from(digest(secret),"hex"));
}
export function discordDb() {
  const key=process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!key)throw new Error("DATABASE_NOT_CONFIGURED");
  return createClient(SUPABASE_URL,key,{auth:{persistSession:false,autoRefreshToken:false}});
}
