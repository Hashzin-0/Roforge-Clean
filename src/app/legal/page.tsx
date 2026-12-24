import {Suspense} from "react";
import {POLICIES,LEGAL_VERSION} from "@/lib/legal/policies";
import {LegalTabs} from "@/components/legal/legal-tabs";
export const metadata={title:"Políticas e regras — Roforge"};
export default function Page(){return <main className="site-shell"><Suspense fallback={<section className="community-section legal-page"><h1>Políticas e regras</h1></section>}><LegalTabs policies={POLICIES} version={LEGAL_VERSION}/></Suspense></main>;}
