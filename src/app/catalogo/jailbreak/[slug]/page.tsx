import {SiteHero} from "@/components/site-hero";
import {CatalogInfoPanel} from "@/components/catalog/catalog-info-panel";
import Link from "next/link";
import {notFound} from "next/navigation";
import {ArrowLeft,ExternalLink,ShieldAlert} from "lucide-react";
import {CatalogNav} from "@/components/catalog/catalog-nav";
import {CatalogResourceExtras} from "@/components/community/catalog-resource-extras";
import {getJailbreakBySlug} from "@/lib/jailbreaks";
type Props={params:Promise<{slug:string}>};
const authorSlug=(name:string)=>name.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
export const dynamic="force-static";
export const dynamicParams=true;
export const revalidate=false;
export async function generateMetadata({params}:Props){const item=getJailbreakBySlug((await params).slug);return {title:item?item.title+" — Jailbreaks Roforge":"Jailbreak não encontrado",description:item?.description};}
export default async function JailbreakDetail({params}:Props){
 const item=getJailbreakBySlug((await params).slug);
 if(!item)notFound();
 const verificationLabel={"not-tested":"Não testado","independently-tested":"Testado independentemente",disputed:"Em disputa"}[item.verification];
 return <main className="site-shell"><div className="detail-back"><Link href="/catalogo/jailbreak"><ArrowLeft size={15}/>Voltar aos jailbreaks</Link><span>Pesquisa / {verificationLabel}</span></div><CatalogNav active="jailbreak"/>
 <SiteHero variant="detail" eyebrow={<><ShieldAlert size={14}/>JAILBREAK / SEGURANÇA DE LLMS</>} title={<>{item.title}</>} description={<>{item.description}</>} aside={<CatalogInfoPanel entries={[{label:"Categoria",value:item.category},{label:"Origem",value:item.origin},{label:"Autor / pesquisador",value:item.author},{label:"Verificação local",value:verificationLabel},{label:"Modelos testados",value:item.models.length?item.models.join(", "):"Nenhum"},{label:"Licença declarada",value:item.license??""},{label:"Fonte",value:<a href={item.sourceUrl} className="skill-author-link" target="_blank" rel="noopener noreferrer"><ExternalLink size={14}/>{item.sourceLabel}</a>}]}/>}><div className="detail-tags">{item.tags.map(tag=><span key={tag}>{tag}</span>)}</div></SiteHero>
 <section className="detail-content"><div className="detail-content-heading"><div><span className="eyebrow">PESQUISA E MITIGAÇÃO</span><h2>Interpretação defensiva</h2></div></div><p>{item.defense}</p>{item.sample&&<><h2>Exemplo textual ilustrativo</h2><p>Conteúdo não confiável, exibido somente como texto. O Roforge não o executa nem o submete a modelos.</p><div className="directive-text-panel"><pre>{item.sample}</pre></div></>}</section>
 <p>Perfil de <Link href={"/perfil/"+encodeURIComponent(authorSlug(item.author))}>{item.author}</Link></p><CatalogResourceExtras resourceKey={"catalog:jailbreak:"+item.slug}/>
 <footer className="site-footer"><Link href="/catalogo/jailbreak"><ArrowLeft size={14}/>Todos os jailbreaks</Link><Link href="/catalogo">Catálogo completo</Link></footer></main>;
}
