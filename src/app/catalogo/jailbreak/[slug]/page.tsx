import {CatalogDetailLink} from "@/components/catalog/catalog-detail-link";
import {catalogTabHref} from "@/lib/catalog-tabs";
import {PublishedResourceDetail} from "@/components/catalog/published-resource-detail";
import {CatalogDetailMaterials} from "@/components/catalog/catalog-detail-materials";
import Link from "next/link";
import {notFound} from "next/navigation";
import {getJailbreakBySlug} from "@/lib/jailbreaks";
type Props={params:Promise<{slug:string}>};
const authorSlug=(name:string)=>name.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
export const dynamic="force-static";
export const dynamicParams=true;
export const revalidate=false;
export async function generateMetadata({params}:Props){const item=getJailbreakBySlug((await params).slug);return {title:item?item.title+" — Jailbreaks Roforge":"Jailbreak não encontrado",description:item?.description};}
export default async function JailbreakDetail({params}:Props){
 const item=getJailbreakBySlug((await params).slug);if(!item)notFound();
 const verificationLabel={"not-tested":"Não testado","independently-tested":"Testado independentemente",disputed:"Em disputa"}[item.verification];
 const key="catalog:jailbreak:"+item.slug;
 return <PublishedResourceDetail area="jailbreak" back={{href:catalogTabHref("jailbreaks"),label:"Voltar aos jailbreaks",category:item.category}}
  eyebrow="Pesquisa de segurança de LLMs" title={item.title} description={item.description} resourceKey={key}
  info={[{label:"Autor / pesquisador",value:item.author},{label:"Categoria",value:item.category},{label:"Origem",value:item.origin},
   {label:"Verificação local",value:verificationLabel},{label:"Modelos testados",value:item.models.length?item.models.join(", "):"Nenhum"},{label:"Licença declarada",value:item.license??""}]}
  tags={item.tags.map(tag=><span key={tag}>{tag}</span>)}
  download={<CatalogDetailLink href={item.sourceUrl} target="_blank" rel="noopener noreferrer">{item.sourceLabel}</CatalogDetailLink>}>
  <CatalogDetailMaterials resourceKey={key}>
   <section className="detail-content"><h2>Interpretação defensiva</h2><p>{item.defense}</p>
    {item.sample&&<><h2>Exemplo textual ilustrativo</h2><p>Conteúdo não confiável, exibido somente como texto. O Roforge não o executa nem o submete a modelos.</p><div className="directive-text-panel"><pre>{item.sample}</pre></div></>}
   </section>
   <p>Perfil de <Link href={"/perfil/"+encodeURIComponent(authorSlug(item.author))}>{item.author}</Link></p>
  </CatalogDetailMaterials>
  <footer className="site-footer"><Link href={catalogTabHref("jailbreaks")}>Todos os jailbreaks</Link><Link href="/catalogo">Catálogo completo</Link></footer>
 </PublishedResourceDetail>;
}
