import {Suspense} from "react";
import {CatalogNav} from "@/components/catalog/catalog-nav";
import {CommunityTabRouter} from "@/components/community/community-tab-router";
type Props={params:Promise<{id:string}>};
export default async function Page({params}:Props){const {id}=await params;return <main className="site-shell"><CatalogNav/><Suspense fallback={<section className="community-section"><p>Carregando seção…</p></section>}><CommunityTabRouter id={id}/></Suspense></main>;}
