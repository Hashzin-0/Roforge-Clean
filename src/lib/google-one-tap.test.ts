import {createHash, webcrypto} from "node:crypto";
import {afterEach, describe, expect, it, vi} from "vitest";
import {
  clearGoogleOneTapSuppression, createGoogleNonce, GOOGLE_ONE_TAP_SIGNED_OUT,
  isGoogleOneTapSuppressed, resolveGoogleClientId, suppressGoogleOneTap, validGoogleClientId,
} from "./google-one-tap";

describe("Google One Tap", () => {
  afterEach(() => { clearGoogleOneTapSuppression(); vi.unstubAllGlobals(); });
  it("accepts only a Google web client ID, never a secret or empty setting", () => {
    expect(validGoogleClientId("123456-abc_DEF.apps.googleusercontent.com")).toBe(true);
    for (const id of [undefined, "", "GOCSPX-secret", "https://example.com", "123-abc.apps.googleusercontent.com.evil.test"])
      expect(validGoogleClientId(id)).toBe(false);
  });
  it("uses the public default only for the matching Supabase project", () => {
    expect(validGoogleClientId(resolveGoogleClientId(undefined,"https://zmcyyuarqaoyjcyodvxi.supabase.co"))).toBe(true);
    expect(resolveGoogleClientId(undefined,"https://other.supabase.co")).toBeUndefined();
    expect(resolveGoogleClientId("custom", "https://zmcyyuarqaoyjcyodvxi.supabase.co")).toBe("custom");
    expect(resolveGoogleClientId("", "https://zmcyyuarqaoyjcyodvxi.supabase.co")).toBe("");
  });
  it("generates a fresh nonce and sends only its SHA-256 digest to GIS", async () => {
    const a = await createGoogleNonce(webcrypto as unknown as Crypto);
    const b = await createGoogleNonce(webcrypto as unknown as Crypto);
    expect(a.nonce).toMatch(/^[a-f0-9]{64}$/);
    expect(a.hashedNonce).toBe(createHash("sha256").update(a.nonce).digest("hex"));
    expect(a.nonce).not.toBe(b.nonce);
  });
  it("remembers sign-out for this tab and can restore the normal login flow", () => {
    const items = new Map<string, string>();
    vi.stubGlobal("sessionStorage", {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => items.set(key, value),
      removeItem: (key: string) => items.delete(key),
    });
    suppressGoogleOneTap();
    expect(items.get(GOOGLE_ONE_TAP_SIGNED_OUT)).toBe("1");
    expect(isGoogleOneTapSuppressed()).toBe(true);
    clearGoogleOneTapSuppression();
    expect(isGoogleOneTapSuppressed()).toBe(false);
  });
  it("still suppresses when browser storage is blocked", () => {
    vi.stubGlobal("sessionStorage", {getItem() { throw Error(); }, setItem() { throw Error(); }, removeItem() { throw Error(); }});
    suppressGoogleOneTap();
    expect(isGoogleOneTapSuppressed()).toBe(true);
    clearGoogleOneTapSuppression();
    expect(isGoogleOneTapSuppressed()).toBe(false);
  });
});
