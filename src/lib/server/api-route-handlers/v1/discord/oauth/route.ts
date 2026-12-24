import { randomBytes } from "node:crypto";
import { equalOAuthValue, discordAuthorizationUrl, discordReturnUrl } from "@/lib/server/discord-oauth";
import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "@/lib/supabase/config";
import { digest, discordDb } from "@/lib/server/discord-bridge";
import { openDiscordToken, sealDiscordToken, verifiedTokenExpiry } from "@/lib/server/discord-delegation";
import { readBoundedJson } from "@/lib/server/request-guard";
import { checkRateLimit } from "@/lib/server/rate-limit";

const ticketSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
const startSchema = z.object({ ticket: ticketSchema.optional() }).strict();
const cookieName = "__Host-roforge-discord-oauth";
const cookieAAD = "roforge-discord-oauth-v1";
const secretBytes = () => randomBytes(32).toString("base64url");
const same = equalOAuthValue;
const reply = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });

function settings() {
  const id = process.env.DISCORD_OAUTH_CLIENT_ID;
  const secret = process.env.DISCORD_OAUTH_CLIENT_SECRET;
  const callback = new URL(process.env.DISCORD_OAUTH_REDIRECT_URI || "https://roforge.vercel.app/api/v1/discord/oauth");
  if (!id || !/^\d{17,20}$/.test(id) || !secret || callback.protocol !== "https:" ||
      callback.pathname !== "/api/v1/discord/oauth" || callback.search || callback.hash || callback.username || callback.password) {
    throw new Error("OAUTH_NOT_CONFIGURED");
  }
  return { id, secret, callback: callback.toString(), origin: callback.origin };
}
async function userFor(token: string) {
  const client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.auth.getUser(token);
  return error ? null : data.user;
}

// Called by the signed-in website. Without a ticket, linking starts in the profile.
export async function POST(request: NextRequest) {
  const token = request.headers.get("authorization")?.match(/^Bearer ([A-Za-z0-9._-]{20,4096})$/i)?.[1];
  if (!token) return reply({ error: "UNAUTHORIZED" }, 401);
  const body = await readBoundedJson(request, 1024);
  if (!body.ok) return body.response;
  const parsed = startSchema.safeParse(body.data);
  if (!parsed.success) return reply({ error: "INVALID_INPUT" }, 400);
  try {
    const config = settings();
    const user = await userFor(token);
    if (!user) return reply({ error: "UNAUTHORIZED" }, 401);
    if (!checkRateLimit("discord-oauth:" + user.id, 15, 60000).allowed) return reply({ error: "RATE_LIMITED" }, 429);
    const db = discordDb();
    const ticket = parsed.data.ticket ?? secretBytes();
    const state = secretBytes();
    const verifier = secretBytes();
    const now = new Date().toISOString();
    const values = {
      user_id: user.id, delegated_token: sealDiscordToken(token, user.id),
      token_expires_at: verifiedTokenExpiry(token), state_digest: digest(state)
    };
    // Expired invitations contain only encrypted tokens and are removed on subsequent use.
    const cleanup = await db.from("discord_connect_tickets").delete().lte("expires_at", now);
    if (cleanup.error) throw cleanup.error;
    if (parsed.data.ticket) {
      const updated = await db.from("discord_connect_tickets").update(values).eq("digest", digest(ticket))
        .gt("expires_at", now).not("discord_id", "is", null).select("digest").maybeSingle();
      if (updated.error) throw updated.error;
      if (!updated.data) return reply({ error: "EXPIRED_TICKET" }, 410);
    } else {
      const inserted = await db.from("discord_connect_tickets").insert({
        digest: digest(ticket), ...values, expires_at: new Date(Date.now() + 600000).toISOString()
      });
      if (inserted.error) throw inserted.error;
    }
    const response = reply({ authorizationUrl: discordAuthorizationUrl(config.id, config.callback, state, verifier) });
    response.cookies.set(cookieName, sealDiscordToken(JSON.stringify({ state, ticket, verifier, fromSite: !parsed.data.ticket }), cookieAAD), {
      httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 600
    });
    return response;
  } catch {
    return reply({ error: "OAUTH_UNAVAILABLE" }, 503);
  }
}

type Flow = { state: string; ticket: string; verifier: string; fromSite: boolean };
type Ticket = {
  discord_id: string | null; guild_id: string | null; channel_id: string | null;
  user_id: string | null; delegated_token: string | null; state_digest: string | null;
};

export async function GET(request: NextRequest) {
  let flow: Flow | undefined;
  let origin = "https://roforge.vercel.app";
  const redirect = (path: string) => {
    const response = NextResponse.redirect(new URL(path, origin), 303);
    response.cookies.set(cookieName, "", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 0 });
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  };
  const failed = () => redirect(flow?.fromSite ? "/perfil?discord=error" : flow ? "/discord/conectar?ticket=" + encodeURIComponent(flow.ticket) + "&error=authorization" : "/perfil?discord=error");
  try {
    const config = settings();
    origin = config.origin;
    const raw = request.cookies.get(cookieName)?.value;
    if (!raw) return failed();
    const value: unknown = JSON.parse(openDiscordToken(raw, cookieAAD));
    const parsed = z.object({ state: ticketSchema, ticket: ticketSchema, verifier: ticketSchema, fromSite: z.boolean() }).safeParse(value);
    if (!parsed.success) return failed();
    flow = parsed.data;
    const params = request.nextUrl.searchParams;
    const state = params.get("state");
    const issuer = params.get("iss");
    const code = params.get("code");
    if (!state || !same(state, flow.state) || (issuer && issuer !== "https://discord.com") || !code || params.has("error")) return failed();
    const db = discordDb();
    const row = await db.from("discord_connect_tickets").select("discord_id,guild_id,channel_id,user_id,delegated_token,state_digest")
      .eq("digest", digest(flow.ticket)).gt("expires_at", new Date().toISOString()).maybeSingle();
    if (row.error || !row.data) return failed();
    const ticket = row.data as Ticket;
    if (!ticket.user_id || !ticket.delegated_token || !ticket.state_digest || !same(ticket.state_digest, digest(state))) return failed();
    const token = openDiscordToken(ticket.delegated_token, ticket.user_id);
    const user = await userFor(token);
    if (!user || user.id !== ticket.user_id) return failed();
    const tokenResponse = await fetch("https://discord.com/api/oauth2/token", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: config.id, client_secret: config.secret, grant_type: "authorization_code",
        code, redirect_uri: config.callback, code_verifier: flow.verifier }),
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10000)
    });
    if (!tokenResponse.ok) return failed();
    const credentials = z.object({ access_token: z.string().min(1) }).safeParse(await tokenResponse.json());
    if (!credentials.success) return failed();
    const identityResponse = await fetch("https://discord.com/api/v10/users/@me", {
      headers: { Authorization: "Bearer " + credentials.data.access_token },
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10000)
    });
    if (!identityResponse.ok) return failed();
    const identity = z.object({ id: z.string().regex(/^\d{17,20}$/) }).safeParse(await identityResponse.json());
    if (!identity.success || (ticket.discord_id && ticket.discord_id !== identity.data.id)) return failed();
    // Consume before writing the account, so the invitation cannot be replayed.
    const consumed = await db.from("discord_connect_tickets").delete().eq("digest", digest(flow.ticket))
      .eq("state_digest", digest(state)).gt("expires_at", new Date().toISOString()).select("digest").maybeSingle();
    if (consumed.error || !consumed.data) return failed();
    const delegated_token = sealDiscordToken(token, user.id);
    const token_expires_at = verifiedTokenExpiry(token);
    const existing = await db.from("discord_accounts").select("discord_id,user_id").eq("discord_id", identity.data.id).maybeSingle();
    if (existing.error || (existing.data && existing.data.user_id !== user.id)) return failed();
    const saved = existing.data
      ? await db.from("discord_accounts").update({ delegated_token, token_expires_at }).eq("discord_id", identity.data.id).eq("user_id", user.id)
      : await db.from("discord_accounts").insert({ discord_id: identity.data.id, user_id: user.id, delegated_token, token_expires_at });
    if (saved.error) return failed();
    return redirect(discordReturnUrl(ticket.guild_id, ticket.channel_id));
  } catch {
    return failed();
  }
}
