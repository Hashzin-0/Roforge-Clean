"use client";

import Script from "next/script";
import {useRouter} from "next/navigation";
import {useEffect, useState} from "react";
import {supabaseBrowser} from "@/lib/supabase/client";
import {SUPABASE_URL} from "@/lib/supabase/config";
import {useAuthUser} from "@/lib/supabase/use-auth";
import {createGoogleNonce, isGoogleOneTapSuppressed, resolveGoogleClientId, suppressGoogleOneTap, validGoogleClientId} from "@/lib/google-one-tap";

type CredentialResponse = {credential?: string};
type GoogleIdentity = {
  initialize: (options: {
    client_id: string;
    callback: (response: CredentialResponse) => void;
    nonce: string;
    context: "signin";
    auto_select: false;
    use_fedcm_for_prompt: true;
    itp_support: true;
  }) => void;
  prompt: () => void;
  cancel: () => void;
  disableAutoSelect: () => void;
};
type GoogleWindow = Window & {google?: {accounts?: {id?: GoogleIdentity}}};

// GIS is a page-global singleton. Do not re-prompt on client-side navigation
// or after the user dismisses it. A new document may prompt again if eligible.
let promptedInDocument = false;

export function GoogleOneTap() {
  const {user, loading} = useAuthUser();
  const router = useRouter();
  const [scriptReady, setScriptReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const clientId = resolveGoogleClientId(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID,SUPABASE_URL);
  const enabled = process.env.NEXT_PUBLIC_GOOGLE_ONE_TAP_ENABLED !== "false" && validGoogleClientId(clientId) && !loading && !user && !failed &&
    typeof window !== "undefined" && !isGoogleOneTapSuppressed();

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_GOOGLE_ONE_TAP_ENABLED === "false" || !validGoogleClientId(clientId)) return;
    const {data: {subscription}} = supabaseBrowser().auth.onAuthStateChange(event => {
      // Other account surfaces can sign out too. Avoid immediately offering
      // the same account again, including after a cross-tab sign-out.
      if (event === "SIGNED_OUT") {
        suppressGoogleOneTap();
        disableGoogleAutoSelect();
      }
    });
    return () => subscription.unsubscribe();
  }, [clientId]);

  useEffect(() => {
    if (!enabled || !scriptReady || !validGoogleClientId(clientId) || promptedInDocument) return;
    const gis = (window as GoogleWindow).google?.accounts?.id;
    if (!gis || !window.crypto?.subtle) return;
    let cancelled = false;
    let initialized = false;
    let consumed = false;
    const start = async () => {
      try {
        // The browser session may have changed while the SDK was loading.
        const {data: {session}, error} = await supabaseBrowser().auth.getSession();
        if (cancelled || error || session || isGoogleOneTapSuppressed()) return;
        const {nonce, hashedNonce} = await createGoogleNonce();
        if (cancelled || isGoogleOneTapSuppressed() || promptedInDocument) return;
        gis.initialize({
          client_id: clientId, nonce: hashedNonce, context: "signin",
          auto_select: false, use_fedcm_for_prompt: true, itp_support: true,
          callback: response => {
            if (cancelled || consumed || !response.credential) return;
            consumed = true;
            // Only Supabase validates the signed token and nonce. Never use
            // unverified JWT claims to create a session or authorize access.
            void supabaseBrowser().auth.signInWithIdToken({
              provider: "google", token: response.credential, nonce,
            }).then(({error: authError}) => {
              if (cancelled) return;
              if (authError) { setFailed(true); return; }
              router.refresh();
            }).catch(() => { if (!cancelled) setFailed(true); });
          },
        });
        initialized = true;
        promptedInDocument = true;
        gis.prompt();
      } catch {
        // The existing explicit Google OAuth button remains available.
        if (!cancelled) setFailed(true);
      }
    };
    void start();
    return () => {
      cancelled = true;
      if (initialized) gis.cancel();
    };
  }, [enabled, scriptReady, clientId, router]);

  if (!enabled) return null;
  return <Script id="roforge-google-identity" src="https://accounts.google.com/gsi/client"
    strategy="afterInteractive" onReady={() => setScriptReady(true)} onError={() => setFailed(true)} />;
}

export function disableGoogleAutoSelect() {
  if (typeof window !== "undefined") (window as GoogleWindow).google?.accounts?.id?.disableAutoSelect();
}
