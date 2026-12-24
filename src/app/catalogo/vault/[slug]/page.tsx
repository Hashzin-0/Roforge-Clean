import {ResourceSyncPanel} from "@/components/catalog/resource-sync-panel";
import {isDoomTextSource} from "@/lib/doom-mounted-vaults";
import {SiteHero} from "@/components/site-hero";
import {CatalogInfoPanel} from "@/components/catalog/catalog-info-panel";
import {CatalogResourceExtras} from "@/components/community/catalog-resource-extras";
import {AvailabilityNotice} from "@/components/catalog/wishlist-ui";
import {availabilityLabel} from "@/lib/resource-lifecycle";
import Link from "next/link";
import {notFound} from "next/navigation";
import {Archive,ArrowLeft,ExternalLink,FolderOpen} from "lucide-react";
import {CatalogNav} from "@/components/catalog/catalog-nav";
import {VaultFileBrowser} from "@/components/catalog/vault-file-browser";
import {VaultDownloadActions} from "@/components/catalog/vault-download-actions";
import {getVaultEntry} from "@/lib/resource-catalog";
import {getVantaFiles,getVantaArchiveOmissions,getVantaArchiveParts,vaultFileUrl} from "@/lib/vault-files";
type Props={params:Promise<{slug:string}>};
// Vault details are cached after the first request, never built for all slugs.
export const dynamic="force-static";
export const dynamicParams=true;
export const revalidate=false;
export async function generateMetadata({params}:Props){const {slug}=await params;const item=await getVaultEntry(slug);return {title:item?item.title+" — Vaults Roforge":"Vault não encontrado"};}
export default async function VaultDetail({params}:Props){
 const {slug}=await params;const item=await getVaultEntry(slug);if(!item)notFound();
 const files=await getVantaFiles(slug);
 const available=files.length;const archiveParts=item.availability==="available"?await getVantaArchiveParts(slug):[];
 const individualFiles=item.availability==="available"?await getVantaArchiveOmissions(slug):[];
 return <main className="site-shell"><div className="detail-back"><Link href="/catalogo/vault" data-cinema-motion="back"><ArrowLeft size={15}/>Voltar aos Vaults</Link><span>Vault / {item.version}</span></div><CatalogNav active="vault"/>
 <SiteHero variant="detail" eyebrow={<><Archive size={14}/>BIBLIOTECA DE CONHECIMENTO</>} title={<>{item.title}</>} description={<>{item.description}</>} aside={<CatalogInfoPanel entries={[{label:"Autor",value:item.authorUrl?<a href={item.authorUrl} target="_blank" rel="noreferrer">{item.author}</a>:item.author},{label:"Versão",value:item.version},{label:"Licença original",value:item.license},{label:"Arquivos incorporados",value:available+" de "+(item.itemCount??"—")}]}/>}><div className="detail-tags">{item.tags.map(tag=><span key={tag}>{tag}</span>)}</div><div className="resource-actions">
 {available>0&&item.availability==="available"&&<><Link className="button-secondary" href={vaultFileUrl(slug,"00 Start Here/Home.md")}><FolderOpen size={15}/>Começar pela Home</Link></>}
 {slug==="doom"&&item.availability==="available"&&<Link className="button-secondary" href={vaultFileUrl(slug,"24 Catalogo/Doom - Acervo unificado.md")}><FolderOpen size={15}/>Como obter o Doom completo</Link>}
 </div><AvailabilityNotice availability={item.availability} resourceKey={"catalog:vault:"+slug}/></SiteHero>
 <section className="resource-section"><div className="resource-section-header"><h2>Disponibilidade e direitos da coleção</h2></div><p>{item.notice}</p>{available<(item.itemCount??0)&&<p>O pacote original enviado contém {item.itemCount} entradas; por enquanto, o repositório disponibiliza {available} arquivos coincidentes com esse pacote. O ZIP deste catálogo contém somente a parte já incorporada, não a coleção completa.</p>}</section>
 <section className="resource-section"><div className="resource-section-header"><h2>Áreas de conhecimento</h2><span>{item.sections.length} seções</span></div><div className="resource-tags">{item.sections.map(section=><span key={section}>{section}</span>)}</div></section>
 {item.availability==="available"&&<section className="resource-section"><div className="resource-section-header"><h2>Baixar arquivos</h2><span>{archiveParts.length} pacote(s) ZIP</span></div><VaultDownloadActions slug={slug} parts={archiveParts} individualFiles={individualFiles}/>{item.redistribution==="permitted"&&(slug==="doom"||isDoomTextSource(item))&&<ResourceSyncPanel kind="vault" slug={slug}/>}</section>}
 <section className="resource-section"><div className="resource-section-header"><h2>Explorar arquivos</h2><span>{available} catalogados · {availabilityLabel(item.availability)}</span></div><VaultFileBrowser slug={slug} downloadable={item.availability==="available"}/></section>
 {item.sourceUrl&&item.availability==="available"&&<a className="resource-source" href={item.sourceUrl} target="_blank" rel="noreferrer">Arquivos no GitHub <ExternalLink size={15}/></a>}
 <p><Link href={"/perfil/"+encodeURIComponent(item.author)}>Perfil de {item.author}</Link></p><CatalogResourceExtras resourceKey={"catalog:vault:"+slug}/><footer className="site-footer"><Link href="/catalogo/vault">Todos os Vaults</Link><Link href="/catalogo">Catálogo completo</Link></footer></main>;
}
