import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

// Only short-lived access tokens are stored. Never store a browser refresh token.
function key() {
  const secret = process.env.ROFORGE_DISCORD_TOKEN_KEY;
  if (!secret || secret.length < 32) throw new Error("DISCORD_DELEGATION_NOT_CONFIGURED");
  return createHash("sha256").update(secret).digest();
}
export function sealDiscordToken(token: string, userId: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  cipher.setAAD(Buffer.from(userId));
  const encrypted = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64url");
}
export function openDiscordToken(value: string, userId: string) {
  const bytes = Buffer.from(value, "base64url");
  if (bytes.length < 29) throw new Error("INVALID_DELEGATION");
  const cipher = createDecipheriv("aes-256-gcm", key(), bytes.subarray(0, 12));
  cipher.setAAD(Buffer.from(userId));
  cipher.setAuthTag(bytes.subarray(12, 28));
  return Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString("utf8");
}
export function verifiedTokenExpiry(token: string) {
  // Call only after Supabase auth.getUser(token) has verified the token.
  const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8")) as { exp?: number };
  if (!Number.isSafeInteger(payload.exp) || !payload.exp || payload.exp * 1000 <= Date.now() + 30000) throw new Error("TOKEN_EXPIRED");
  return new Date(payload.exp * 1000).toISOString();
}
