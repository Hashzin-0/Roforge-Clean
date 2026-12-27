import Link from "next/link";
import {CatalogCardFrame} from "@/components/catalog/catalog-card-frame";
import {ResourceSeals} from "@/components/catalog/resource-seals";
import {officialStudioPlugin as studio} from "@/lib/official-studio-plugin";
import {getStudioPluginCards} from "@/lib/studio-plugin-catalog";
import { StudioConnections } from "@/components/catalog/studio-connections";
import {Suspense} from "react";
import {CatalogNav} from "@/components/catalog/catalog-nav";
import {AdaptiveCatalog} from "@/components/catalog/adaptive-catalog";
import {RobloxAccountConnect} from "@/components/catalog/roblox-account-connect";
export const metadata={title:"Plugins — Catálogo Roforge"};
export default function Page(){return <main className="site-shell"><CatalogNav active="plugin"/><div className="resource-grid"><CatalogCardFrame href={studio.href} presentation={{author:studio.author,tags:[...studio.tags]}} seals={<ResourceSeals origin={studio.origin} officialLabel="Plugin oficial" availability={studio.availability}/>}>
 <Link className="rf-resource-main" href={studio.href}><h2>{studio.title}</h2><p>{studio.description}</p><span>Em desenvolvimento • Ver código-fonte</span></Link>
 </CatalogCardFrame></div><RobloxAccountConnect/><StudioConnections/><Suspense fallback={<section className="adaptive-loading">Carregando recursos…</section>}><AdaptiveCatalog kind="plugin" items={getStudioPluginCards()}/></Suspense></main>;}
