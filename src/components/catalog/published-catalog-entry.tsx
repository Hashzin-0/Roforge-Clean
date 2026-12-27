import {catalogTabHref} from "@/lib/catalog-tabs";
import {PublishedResourceDetail} from "./published-resource-detail";
import {AvailabilityNotice} from "./wishlist-ui";
import {CatalogInstallCommands} from "./catalog-install-commands";
import {SkillDownloadActions} from "./skill-download-actions";
import {SkillDetailTabs} from "./skill-detail-tabs";
import {MarkdownContent} from "./markdown-content";
import {CatalogResourceExtras} from "@/components/community/catalog-resource-extras";
import type {CatalogItem} from "@/lib/catalog";
import type {StudioPluginCard} from "@/lib/studio-plugin-catalog";
import {BookOpen,Download,ExternalLink} from "lucide-react";
import Link from "next/link";

const categoryLabels={
 agent:{name:"Agent",section:"Agentes",back:"Voltar aos agentes"},
 mcp:{name:"MCP",section:"MCPs",back:"Voltar aos MCPs"},
 plugin:{name:"Plugin",section:"Plugins",back:"Voltar aos plugins"}
};
export function PublishedCatalogEntry({item,kind}:{item:CatalogItem|StudioPluginCard;kind:keyof typeof categoryLabels}){
 const labels=categoryLabels[kind],path=catalogTabHref(({agent:"agents",mcp:"mcps",plugin:"plugins"} as const)[kind]),key="catalog:"+kind+":"+item.slug;
 const ready=(item.availability??"available")==="available";
 const authorSlug=item.author.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
 const tabs=[
  {id:"overview",title:"Visão geral",content:<section className="skill-overview"><div><h2>{item.title}</h2><p>{item.description}</p>
   {item.sourceUrl&&<a className="skill-git-link" href={item.sourceUrl} target="_blank" rel="noopener noreferrer">Ver fonte <ExternalLink size={15}/></a>}
   <p><Link href={"/perfil/"+encodeURIComponent(authorSlug)}>Perfil de {item.author}</Link></p></div>
   <div className="skill-reference-preview"><BookOpen size={36}/><strong>{labels.name}</strong><span>{item.category}</span></div></section>},
  ...(item.content?[{id:"documentation",title:"Documentação",content:<section className="detail-content"><MarkdownContent content={item.content}/></section>}]:[]),
  ...(item.installCommands?.length?[{id:"installation",title:"Como usar",content:<CatalogInstallCommands commands={item.installCommands}/>}]:[]),
  ...(item.kind==="plugin"?[{id:"package",title:"Plugin e licença",content:<section className="skill-files-section">
   <h2>Plugin do Roblox Studio</h2><p><a href={item.releaseUrl} target="_blank" rel="noopener noreferrer">Versão {item.version} na origem</a></p>
   <h3>O que o plugin faz</h3><ul>{item.permissions.map(line=><li key={line}>{line}</li>)}</ul>
   <h3>Antes de instalar</h3><ul>{item.notes.map(line=><li key={line}>{line}</li>)}</ul>
   <p>SHA-256 do ZIP: <code style={{overflowWrap:"anywhere"}}>{item.sha256}</code></p>
   <p>Curadoria estática. O Roforge não instalou nem testou este plugin no Studio.</p></section>}]:[]),
  ...(item.kind!=="plugin"?[{id:"community",title:"Comunidade",content:<CatalogResourceExtras resourceKey={key}/>}]:[])
 ];
 return <PublishedResourceDetail area={kind} back={{href:path,label:labels.back,category:item.category}}
  eyebrow={labels.name} title={item.title} description={item.description} origin={item.origin} resourceKey={key}
  info={[{label:"Autor",value:item.authorUrl?<a href={item.authorUrl} target="_blank" rel="noopener noreferrer">{item.author}</a>:item.author},
   {label:"Formato",value:item.kind==="plugin"?"Roblox Studio / ZIP":kind==="mcp"?"Servidor MCP":"Markdown"},
   {label:item.kind==="plugin"?"Licença":"Origem",value:item.kind==="plugin"?<a href={item.licenseUrl} target="_blank" rel="noopener noreferrer">{item.license}</a>:item.origin}]}
  note={item.note} tags={item.tags.map(tag=><span key={tag}>{tag.toUpperCase()}</span>)}
  availability={item.kind!=="plugin"&& !ready?<AvailabilityNotice availability={item.availability??"available"} resourceKey={key}/>:null}
  download={<>
   {kind==="agent"&&<SkillDownloadActions kind="agent" slug={item.slug} availability={item.availability} markdownUrl={item.downloadUrl} hasCompletePackage={(item.files?.length??0)>1}/>}
   {ready&&item.kind==="plugin"&&item.downloadUrl&&<a className="skill-git-link" href={item.downloadUrl} download><Download size={16}/>Baixar pacote ZIP</a>}
   {item.sourceUrl&&<a className="skill-git-link" href={item.sourceUrl} target="_blank" rel="noopener noreferrer">Ver fonte <ExternalLink size={15}/></a>}
  </>}>
  <SkillDetailTabs tabs={tabs} layout="sidebar"/>
  <footer className="site-footer"><Link href={path}>Todos os {labels.section}</Link></footer>
 </PublishedResourceDetail>;
}
