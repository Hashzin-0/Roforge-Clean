import {SiteHero} from "@/components/site-hero";
import {CatalogInfoPanel} from "@/components/catalog/catalog-info-panel";
import {CatalogResourceExtras} from "@/components/community/catalog-resource-extras";
import Link from "next/link";
import {notFound} from "next/navigation";
import {ArrowLeft,ExternalLink,FileText} from "lucide-react";
import {CatalogNav} from "@/components/catalog/catalog-nav";
import {DirectiveActions} from "@/components/catalog/directive-actions";
import {DIRECTIVE_LIMITS,getDirectiveBySlug} from "@/lib/directives";
type Props={params:Promise<{slug:string}>};
export const dynamic="force-static";
export const dynamicParams=true;
export const revalidate=false;
export async function generateMetadata({params}:Props){
  const {slug}=await params;const item=await getDirectiveBySlug(slug);
  return {title:item?item.title+" — Diretrizes Roforge":"Diretriz não encontrada",description:item?.description};
}
export default async function DirectiveDetailPage({params}:Props){
  const {slug}=await params;const item=await getDirectiveBySlug(slug);if(!item)notFound();
  const max=DIRECTIVE_LIMITS[item.scope];
  return <main className="site-shell"><div className="detail-back"><Link href="/catalogo/diretriz" data-cinema-motion="back"><ArrowLeft size={15}/>Voltar às diretrizes</Link><span>{item.scope==="geral"?"Geral":"Projeto"}</span></div><CatalogNav active="directive"/>
  <SiteHero variant="detail" eyebrow={<><FileText size={14}/>DIRETRIZ / {item.origin==="own"?"PRÓPRIA":item.origin==="partner"?"PARCEIRO":"EXTERNA"}</>} title={<>{item.title}</>} description={<>{item.description}</>} aside={<CatalogInfoPanel entries={[{label:"Tipo",value:item.scope==="geral"?"Geral":"Projeto"},{label:"Origem",value:item.origin==="own"?"Própria":item.origin==="partner"?"Parceiro":"Externa"},{label:"Autor / mantenedor",value:item.authorUrl?<a className="skill-author-link" href={item.authorUrl} target="_blank" rel="noopener noreferrer">{item.author}</a>:item.author},{label:"Caracteres",value:item.characters.toLocaleString("pt-BR")+" / "+max.toLocaleString("pt-BR")},{label:"Licença declarada",value:item.license??""},{label:"Fonte",value:<a className="skill-author-link" href={item.sourceUrl} target="_blank" rel="noopener noreferrer"><ExternalLink size={13}/>{item.sourceLabel}</a>}]}/>}><div className="detail-tags">{item.tags.map(tag=><span key={tag}>{tag}</span>)}</div><DirectiveActions content={item.content} downloadUrl={item.downloadUrl}/></SiteHero>
  <section className="detail-content"><div className="detail-content-heading"><div><span className="eyebrow">CONTEÚDO ORIGINAL</span><h2>Texto completo</h2></div><span><FileText size={15}/>{item.characters.toLocaleString("pt-BR")} caracteres</span></div><div className="directive-text-panel"><pre>{item.content}</pre></div></section>
  <p><Link href={"/perfil/"+encodeURIComponent(item.author)}>Perfil de {item.author}</Link></p><CatalogResourceExtras resourceKey={"catalog:diretriz:"+slug}/><footer className="site-footer"><Link href="/catalogo/diretriz" data-cinema-motion="back"><ArrowLeft size={14}/>Todas as diretrizes</Link><Link href="/catalogo">Catálogo completo</Link></footer></main>;
}
