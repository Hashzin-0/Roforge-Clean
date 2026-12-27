import {catalogTabHref} from "@/lib/catalog-tabs";
import {PublishedResourceDetail} from "@/components/catalog/published-resource-detail";
import {CatalogDetailMaterials} from "@/components/catalog/catalog-detail-materials";
import Link from "next/link";
import {notFound} from "next/navigation";
import {ExternalLink} from "lucide-react";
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
 const max=DIRECTIVE_LIMITS[item.scope],key="catalog:diretriz:"+slug;
 return <PublishedResourceDetail area="directive" back={{href:catalogTabHref("directives"),label:"Voltar às diretrizes",category:item.scope}}
  eyebrow="Diretriz" title={item.title} description={item.description} origin={item.origin} resourceKey={key}
  info={[{label:"Autor / mantenedor",value:item.authorUrl?<a href={item.authorUrl} target="_blank" rel="noopener noreferrer">{item.author}</a>:item.author},
   {label:"Tipo",value:item.scope==="geral"?"Geral":"Projeto"},{label:"Caracteres",value:item.characters.toLocaleString("pt-BR")+" / "+max.toLocaleString("pt-BR")},
   {label:"Licença declarada",value:item.license??""},{label:"Fonte",value:<a href={item.sourceUrl} target="_blank" rel="noopener noreferrer"><ExternalLink size={13}/>{item.sourceLabel}</a>}]}
  tags={item.tags.map(tag=><span key={tag}>{tag}</span>)} download={<DirectiveActions content={item.content} downloadUrl={item.downloadUrl}/>}>
  <CatalogDetailMaterials resourceKey={key}>
   <section className="detail-content"><h2>Texto completo</h2><p>{item.characters.toLocaleString("pt-BR")} caracteres</p><div className="directive-text-panel"><pre>{item.content}</pre></div></section>
   <p><Link href={"/perfil/"+encodeURIComponent(item.author)}>Perfil de {item.author}</Link></p>
  </CatalogDetailMaterials>
  <footer className="site-footer"><Link href={catalogTabHref("directives")}>Todas as diretrizes</Link><Link href="/catalogo">Catálogo completo</Link></footer>
 </PublishedResourceDetail>;
}
