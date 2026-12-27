import "../../api/api-detail.css";
import {McpToolDirectory} from "@/components/catalog/mcp-tool-directory";
import {getMcpToolReference} from "@/lib/server/mcp-server";
import {PublishedCatalogEntry} from "@/components/catalog/published-catalog-entry";
import {Suspense} from "react";
import {CatalogNav} from "@/components/catalog/catalog-nav";
import {AdaptiveCatalog} from "@/components/catalog/adaptive-catalog";
import {getCatalogEntry} from "@/lib/catalog";
export const dynamic="force-static";
export const dynamicParams=true;
export const revalidate=false;
type Props={params:Promise<{slug:string}>};
export const metadata={title:"MCP — Catálogo Roforge"};
export default async function Page({params}:Props){
 const {slug}=await params;
 const item=await getCatalogEntry("mcp",slug);
 if(item)return <PublishedCatalogEntry item={item} kind="mcp" documentation={item.slug==="roforge-serverless"?<McpToolDirectory reference={getMcpToolReference()}/>:undefined}/>;
 return <main className="site-shell"><CatalogNav active="mcp"/><Suspense fallback={<section className="adaptive-loading">Carregando detalhes…</section>}><AdaptiveCatalog kind="mcp" items={[]} initialSlug={slug}/></Suspense></main>;
}
