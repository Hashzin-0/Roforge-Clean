import {PublishedResourceDetail} from "./published-resource-detail";
import {AvailabilityNotice} from "./wishlist-ui";
import {CatalogInstallCommands} from "./catalog-install-commands";
import {SkillDownloadActions} from "./skill-download-actions";
import {MarkdownContent} from "./markdown-content";
import {CatalogResourceExtras} from "@/components/community/catalog-resource-extras";
import type {CatalogItem} from "@/lib/catalog";
import type {StudioPluginCard} from "@/lib/studio-plugin-catalog";
import {BookOpen,Download,ExternalLink} from "lucide-react";
import Link from "next/link";

const categoryLabels={
 agent:{name:"AGENT",section:"Agentes",back:"Voltar aos agentes"},
 mcp:{name:"MCP",section:"MCPs",back:"Voltar aos MCPs"},
 plugin:{name:"PLUGIN",section:"Plugins",back:"Voltar aos plugins"}
};
export function PublishedCatalogEntry({item,kind}:{item:CatalogItem|StudioPluginCard;kind:keyof typeof categoryLabels}){
 const labels=categoryLabels[kind],path="/catalogo/"+kind,key="catalog:"+kind+":"+item.slug;
 const ready=(item.availability??"available")==="available";
 const authorSlug=item.author.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
 return <PublishedResourceDetail area={kind} back={{href:path,label:labels.back,category:item.category}}
  eyebrow={labels.name+" / "+item.origin.toUpperCase()} title={item.title} description={item.description}
  info={[{label:"Autor",value:item.authorUrl?<a href={item.authorUrl} target="_blank" rel="noopener noreferrer">{item.author} <ExternalLink size={13}/></a>:item.author},
  {label:"Formato",value:item.kind==="plugin"?"Roblox Studio / ZIP":kind==="mcp"?"Servidor MCP":"Markdown"},
  {label:item.kind==="plugin"?"Licença":"Origem",value:item.kind==="plugin"?<a href={item.licenseUrl} target="_blank" rel="noopener noreferrer">{item.license}</a>:item.origin}]}
  note={item.note} tags={item.tags.map(tag=><span key={tag}>{tag.toUpperCase()}</span>)}
  availability={item.kind!=="plugin"?<AvailabilityNotice availability={item.availability??"available"} resourceKey={key}/>:null}>
  <section className="resource-section">
   <h2>Pré-visualização</h2>
   <div className="asset-preview"><div className="asset-preview-fallback"><BookOpen size={36}/><p>{item.kind==="plugin"?"Curadoria estática. O Roforge não instalou nem testou este plugin no Studio.":"Consulte a documentação e as instruções de uso abaixo."}</p></div></div>
   <div className="resource-actions">
    {item.sourceUrl&&<a className="button-secondary" href={item.sourceUrl} target="_blank" rel="noopener noreferrer">Ver fonte <ExternalLink size={15}/></a>}
    {kind==="agent"&&<SkillDownloadActions kind="agent" slug={item.slug} availability={item.availability} markdownUrl={item.downloadUrl} hasCompletePackage={(item.files?.length??0)>1}/>}
    {ready&&item.kind==="plugin"&&item.downloadUrl&&<a className="button-secondary" href={item.downloadUrl} download>Baixar pacote ZIP <Download size={15}/></a>}
   </div>
  </section>
  <p><Link href={"/perfil/"+encodeURIComponent(authorSlug)}>Perfil de {item.author}</Link></p>
  {item.kind!=="plugin"&&<CatalogResourceExtras resourceKey={key}/>}
  {item.kind==="plugin"&&<section className="resource-section">
   <h2>Plugin do Roblox Studio</h2><p><a href={item.releaseUrl} target="_blank" rel="noopener noreferrer">Versão {item.version} na origem</a></p>
   <h3>O que o plugin faz</h3><ul>{item.permissions.map(line=><li key={line}>{line}</li>)}</ul>
   <h3>Antes de instalar</h3><ul>{item.notes.map(line=><li key={line}>{line}</li>)}</ul>
   <p>SHA-256 do ZIP: <code style={{overflowWrap:"anywhere"}}>{item.sha256}</code></p>
  </section>}
  {item.content&&<section className="detail-content"><h2>Documentação</h2><MarkdownContent content={item.content}/></section>}
  {!!item.installCommands?.length&&<CatalogInstallCommands commands={item.installCommands}/>}
  <footer className="site-footer"><Link href={path}>Todos os {labels.section}</Link></footer>
 </PublishedResourceDetail>;
}
