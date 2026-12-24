import {SiteHero} from "@/components/site-hero";
import Link from "next/link";
import {ArrowLeft} from "lucide-react";
import {AvailabilityNotice} from "@/components/catalog/wishlist-ui";
import {CatalogResourceExtras} from "@/components/community/catalog-resource-extras";
import {enginePreview,availabilityLabel} from "@/lib/resource-lifecycle";
import {releaseOverrides} from "@/lib/server/resource-lifecycle";
export async function EngineModePreview({slug}:{slug:string}){
 const e=enginePreview(slug);if(!e)return null;
 const overrides=await releaseOverrides();
 const availability=overrides.get("catalog:engine:"+slug)??e.availability;
 return <section className="engine-mode-preview">
 <div className="detail-back"><Link href="/engines?tab=interfaces"><ArrowLeft size={15}/>Interfaces</Link><span>ENGINE / {availabilityLabel(availability)}</span></div>
 <SiteHero variant="detail" eyebrow={<>ENGINE ROFORGE</>} title={<>{e.title}</>} description={<>{e.description}</>} aside={<aside className="detail-meta"><div><small>Estado</small><strong>{availabilityLabel(availability)}</strong></div>
 <div><small>Execução</small><strong>Ainda não implementada</strong></div><div><small>Integração</small><strong>Roblox Studio / API / MCP</strong></div></aside>}>
 <AvailabilityNotice availability={availability} resourceKey={"catalog:engine:"+slug}/>
 </SiteHero>
 <section className="resource-section"><h2>Funcionalidades previstas</h2><div className="resource-tags">{e.features.map(x=><span key={x}>{x}</span>)}</div>
 <p>Os contratos REST e MCP já permitem consultar o estado desta engine. As chamadas de execução retornam indisponibilidade explícita, sem simular criação ou alteração de dados.</p>
 </section><CatalogResourceExtras resourceKey={"catalog:engine:"+slug}/></section>;
}
