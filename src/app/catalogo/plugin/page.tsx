import {getStudioPluginCards} from "@/lib/studio-plugin-catalog";
import { StudioConnections } from "@/components/catalog/studio-connections";
import {Suspense} from "react";
import {CatalogNav} from "@/components/catalog/catalog-nav";
import {AdaptiveCatalog} from "@/components/catalog/adaptive-catalog";
import {RobloxAccountConnect} from "@/components/catalog/roblox-account-connect";
export const metadata={title:"Plugins — Catálogo Roforge"};
export default function Page(){return <main className="site-shell"><CatalogNav active="plugin"/><RobloxAccountConnect/><StudioConnections/><Suspense fallback={<section className="adaptive-loading">Carregando recursos…</section>}><AdaptiveCatalog kind="plugin" items={getStudioPluginCards()}/></Suspense></main>;}
