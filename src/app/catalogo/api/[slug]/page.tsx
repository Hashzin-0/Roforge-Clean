import {CatalogDetailLink} from "@/components/catalog/catalog-detail-link";
import "../api-detail.css";
import {catalogTabHref} from "@/lib/catalog-tabs";
import {ApiOperation} from "@/components/catalog/api-operation";
import {PublishedResourceDetail} from "@/components/catalog/published-resource-detail";
import {CatalogDetailMaterials} from "@/components/catalog/catalog-detail-materials";
import {MarkdownContent} from "@/components/catalog/markdown-content";
import Link from "next/link";
import {notFound} from "next/navigation";
import {getCatalogEntry} from "@/lib/catalog";
type Props={params:Promise<{slug:string}>};
export const dynamic="force-static";
export const dynamicParams=true;
export const revalidate=false;
export async function generateMetadata({params}:Props){const {slug}=await params;const item=await getCatalogEntry("api",slug);return item?{title:item.title+" — APIs Roforge",description:item.description}:{title:"API não encontrada — Roforge"};}
export default async function ApiDetail({params}:Props){
 const {slug}=await params;const item=await getCatalogEntry("api",slug);if(!item)notFound();
 const key="catalog:api:"+slug;
 const ownEndpoint=item.origin==="own"&&!!item.endpoint;
 return <PublishedResourceDetail area="api" back={{href:ownEndpoint?"/catalogo/api/roforge":catalogTabHref("apis"),label:ownEndpoint?"Voltar à Roforge API":"Voltar às APIs",category:item.category}} eyebrow={ownEndpoint?"ROFORGE API / OPERAÇÃO":"REFERÊNCIA EXTERNA"}
  title={item.title} description={item.description} origin={item.origin} resourceKey={key} note={item.note}
  info={[{label:"Mantenedor",value:item.author},{label:"Categoria",value:item.category}]}
  download={item.sourceUrl&&<CatalogDetailLink href={item.sourceUrl} target={item.sourceUrl.startsWith("http")?"_blank":undefined} rel="noreferrer">{item.sourceLabel}</CatalogDetailLink>}>
  <CatalogDetailMaterials resourceKey={key}>
   {ownEndpoint&&item.method&&item.endpoint&&<ApiOperation method={item.method} endpoint={item.endpoint}/>}
   <section className="detail-content rf-api-documentation">
    <h2>{ownEndpoint?"Notas da operação":"Documentação"}</h2>{item.content?<MarkdownContent content={item.content}/>:<p>Consulte a documentação na origem.</p>}
   </section>
   <p><Link href={"/perfil/"+encodeURIComponent(item.author)}>Perfil de {item.author}</Link></p>
  </CatalogDetailMaterials>
  <footer className="site-footer"><Link href={catalogTabHref("apis")}>Todas as APIs</Link><Link href="/catalogo">Catálogo completo</Link></footer>
 </PublishedResourceDetail>;
}
