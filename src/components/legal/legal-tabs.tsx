"use client";
import Link from "next/link";
import {useSearchParams} from "next/navigation";
import type {LegalPolicy} from "@/lib/legal/policies";
export function LegalTabs({policies,version}:{policies:LegalPolicy[];version:string}){
 const tab=useSearchParams().get("tab");const selected=policies.find(x=>x.slug===tab)??policies[0];
 return <section className="community-section legal-page"><h1>Políticas, privacidade e regras</h1><p>Versão: {version}. Documentos institucionais do Roforge.</p>
 <nav className="legal-tab-navigation" aria-label="Documentos legais">{policies.map(x=><Link key={x.slug} href={"/legal?tab="+x.slug} aria-current={selected.slug===x.slug?"page":undefined} className={selected.slug===x.slug?"selected":""}>{x.title}</Link>)}</nav>
 <article className="legal-document" key={selected.slug}><h2>{selected.title}</h2><p>{selected.summary}</p>{selected.sections.map(s=><section key={s.heading} className="legal-section"><h3>{s.heading}</h3>{s.paragraphs.map((p,i)=><p key={i}>{p}</p>)}</section>)}
</article>
 <p>Gerencie seus dados e preferências em <Link href="/perfil?tab=privacidade">Privacidade e dados</Link>.</p></section>;
}
