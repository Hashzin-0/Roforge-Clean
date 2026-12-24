import {ApiOperation} from "@/components/catalog/api-operation";
import {CatalogResourceExtras} from "@/components/community/catalog-resource-extras";
import {SiteHero} from "@/components/site-hero";
import {CatalogInfoPanel} from "@/components/catalog/catalog-info-panel";
import Link from "next/link";
import {notFound} from "next/navigation";
import {ArrowLeft,ArrowUpRight,Braces,ExternalLink} from "lucide-react";
import {CatalogNav} from "@/components/catalog/catalog-nav";
import {MarkdownContent} from "@/components/catalog/markdown-content";
import {getCatalogEntry} from "@/lib/catalog";
type Props={params:Promise<{slug:string}>};
export const dynamic="force-static";
export const dynamicParams=true;
export const revalidate=false;
export async function generateMetadata({params}:Props){const {slug}=await params;const item=await getCatalogEntry("api",slug);return item?{title:item.title+" — APIs Roforge",description:item.description}:{title:"API não encontrada — Roforge"};}
export default async function ApiDetail({params}:Props){const {slug}=await params;const item=await getCatalogEntry("api",slug);if(!item)notFound();return <main className="site-shell"><div className="detail-back"><Link href="/catalogo/api" data-cinema-motion="back"><ArrowLeft size={15}/>Voltar às APIs</Link><span>{item.category}</span></div><CatalogNav active="api"/><SiteHero variant="detail" eyebrow={<><Braces size={14}/>API / {item.origin==="own"?"PRÓPRIA":item.origin==="partner"?"PARCEIRO":"EXTERNA"}</>} title={<>{item.title}</>} description={<>{item.description}</>} aside={<CatalogInfoPanel entries={[{label:"Origem",value:item.origin==="own"?"Própria":item.origin==="partner"?"Parceiro":"Externa"},{label:"Mantenedor",value:item.author},{label:"Categoria",value:item.category}]} note={item.note}/>}>{item.endpoint&&<div className="api-endpoint-line"><strong>{item.method}</strong><code>{item.endpoint}</code></div>}{item.sourceUrl&&<a className="button-primary detail-source-button" href={item.sourceUrl} target={item.sourceUrl.startsWith("http")?"_blank":undefined} rel="noreferrer"><ExternalLink size={16}/>{item.sourceLabel}<ArrowUpRight size={15}/></a>}</SiteHero><section className="detail-content"><div className="detail-content-heading"><div><span className="eyebrow">CONTRATO E REFERÊNCIA</span><h2>Documentação</h2></div><span>{item.method??"REST API"}</span></div>{item.content?<MarkdownContent content={item.content}/>:<p>Consulte a documentação na origem.</p>}</section>{item.origin==="own"&&item.method&&item.endpoint&&<ApiOperation method={item.method} endpoint={item.endpoint}/>}<p><Link href={"/perfil/"+encodeURIComponent(item.author)}>Perfil de {item.author}</Link></p><CatalogResourceExtras resourceKey={"catalog:api:"+slug}/><footer className="site-footer"><Link href="/catalogo/api" data-cinema-motion="back"><ArrowLeft size={14}/>Todas as APIs</Link><Link href="/catalogo">Catálogo completo</Link></footer></main>;}
