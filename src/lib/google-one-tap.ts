/** Google Identity Services is optional: OAuth remains the fallback when the
 * client ID, Web Crypto, browser support or Google's prompt is unavailable. */
// Public Web OAuth client ID returned by the default Supabase project's
// Google authorization endpoint. It is not the OAuth client secret.
// Other Supabase projects must provide their own ID explicitly.
const DEFAULT_SUPABASE_URL="https://zmcyyuarqaoyjcyodvxi.supabase.co";
const DEFAULT_GOOGLE_WEB_CLIENT_ID="559382633893-3mm0lo6j01g4nll2q9an544akahdj404.apps.googleusercontent.com";
export function resolveGoogleClientId(override:string|undefined,supabaseUrl:string){
  return override ?? (supabaseUrl===DEFAULT_SUPABASE_URL ? DEFAULT_GOOGLE_WEB_CLIENT_ID : undefined);
}

export const GOOGLE_ONE_TAP_SIGNED_OUT = "roforge:google-one-tap:signed-out";
let signedOutInMemory = false;

export function validGoogleClientId(value: string | undefined): value is string {
  return typeof value === "string" && /^\d+-[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(value);
}

export async function createGoogleNonce(cryptoApi: Crypto = crypto) {
  // Supabase compares SHA-256(raw nonce) with the nonce in Google's ID token.
  // The raw nonce never goes to Google and is not persisted or logged.
  const bytes = cryptoApi.getRandomValues(new Uint8Array(32));
  const nonce = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
  const digest = await cryptoApi.subtle.digest("SHA-256", new TextEncoder().encode(nonce));
  const hashedNonce = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
  return {nonce, hashedNonce};
}

export function isGoogleOneTapSuppressed() {
  try { return signedOutInMemory || sessionStorage.getItem(GOOGLE_ONE_TAP_SIGNED_OUT) === "1"; }
  catch { return signedOutInMemory; }
}

export function suppressGoogleOneTap() {
  signedOutInMemory = true;
  try { sessionStorage.setItem(GOOGLE_ONE_TAP_SIGNED_OUT, "1"); } catch { /* Storage may be blocked. */ }
}

export function clearGoogleOneTapSuppression() {
  signedOutInMemory = false;
  try { sessionStorage.removeItem(GOOGLE_ONE_TAP_SIGNED_OUT); } catch { /* Storage may be blocked. */ }
}
