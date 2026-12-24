import { Suspense } from "react";
import { McpOAuthConsent } from "@/components/auth/mcp-oauth-consent";
export default function ConsentPage(){return <Suspense fallback={<main>Carregando autorização…</main>}><McpOAuthConsent/></Suspense>;}
