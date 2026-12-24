import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { discordAuthorizationUrl, discordReturnUrl, equalOAuthValue } from "./discord-oauth";

describe("Discord OAuth", () => {
  it("requests only identity and uses S256 PKCE", () => {
    const url = new URL(discordAuthorizationUrl("123", "https://example.com/callback", "state", "verifier"));
    expect(url.origin).toBe("https://discord.com");
    expect(url.searchParams.get("scope")).toBe("identify");
    expect(url.searchParams.get("state")).toBe("state");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("code_challenge")).toBe(createHash("sha256").update("verifier").digest("base64url"));
    expect(url.searchParams.has("code_verifier")).toBe(false);
  });
  it("compares state and only returns to valid Discord destinations", () => {
    expect(equalOAuthValue("a", "a")).toBe(true);
    expect(equalOAuthValue("a", "b")).toBe(false);
    expect(discordReturnUrl("https://evil.example", "123")).toBe("https://discord.com/channels/@me");
    expect(discordReturnUrl("12345678901234567", "12345678901234568")).toBe("https://discord.com/channels/12345678901234567/12345678901234568");
  });
});
