import { createHash, timingSafeEqual } from "node:crypto";

export function equalOAuthValue(a: string, b: string) {
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(a), hash(b));
}

export function discordAuthorizationUrl(clientId: string, callback: string, state: string, verifier: string) {
  const url = new URL("https://discord.com/oauth2/authorize");
  url.search = new URLSearchParams({
    response_type: "code", client_id: clientId, redirect_uri: callback, scope: "identify", state,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256"
  }).toString();
  return url.toString();
}

export function discordReturnUrl(guildId: string | null, channelId: string | null) {
  const id = /^\d{17,20}$/;
  return guildId && channelId && id.test(guildId) && id.test(channelId)
    ? "https://discord.com/channels/" + guildId + "/" + channelId
    : "https://discord.com/channels/@me";
}
