import {catalogTabHref} from "@/lib/catalog-tabs";
import {CatalogInteractions} from "@/components/community/catalog-interactions";
import {ResourceConnections} from "@/components/community/resource-connections";
import {CommunityRoadmap} from "@/components/community/community-roadmap-ui";
import {CommunityFAQ} from "@/components/community/community-faq-ui";
import {CommunityShowcaseGallery} from "@/components/community/community-showcase-ui";
import {ResourceSyncPanel} from "@/components/catalog/resource-sync-panel";
import Link from "next/link";
import {notFound} from "next/navigation";
import {ArrowUpRight,BookOpen,Download,ExternalLink,File,FileText,Folder,FolderOpen,Video,Images} from "lucide-react";
import {SkillDetailTabs} from "@/components/catalog/skill-detail-tabs";
import {SkillIdeInstall} from "@/components/catalog/skill-ide-install";
import {SkillDownloadActions} from "@/components/catalog/skill-download-actions";
import {SkillDetailActions,SkillDetailRecommendations,SkillCodePreview} from "@/components/catalog/skill-detail-controls";
import {PublishedResourceDetail} from "@/components/catalog/published-resource-detail";
import {AvailabilityNotice} from "@/components/catalog/wishlist-ui";
import {CatalogInstallCommands} from "@/components/catalog/catalog-install-commands";
import {MarkdownContent} from "@/components/catalog/markdown-content";
import {SkillReferenceGallery} from "@/components/catalog/skill-reference-gallery";
import {getCatalogEntry,getCatalogIndex,type CatalogFile} from "@/lib/catalog";
import {relatedSkills,firstCodeExample} from "@/lib/skill-detail";

type Props={params:Promise<{slug:string}>};
type FileNode={name:string;path?:string;url?:string;downloadable?:boolean;children:FileNode[]};
function makeFileTree(files:CatalogFile[]):FileNode[]{
 const root:FileNode[]=[];
 for(const file of files){const parts=file.path.split("/");let level=root;parts.forEach((part,index)=>{let node=level.find(item=>item.name===part);if(!node){node={name:part,children:[]};level.push(node);}if(index===parts.length-1){node.path=file.path;node.url=file.url;node.downloadable=file.downloadable;}level=node.children;});}
 const sort=(nodes:FileNode[])=>{nodes.sort((a,b)=>Number(Boolean(b.children.length))-Number(Boolean(a.children.length))||a.name.localeCompare(b.name,"pt-BR"));nodes.forEach(node=>sort(node.children));};sort(root);return root;
}
function FileTree({nodes}:{nodes:FileNode[]}){return <ul className="skill-file-tree">{nodes.map(node=><li key={node.path??node.name}>{node.children.length?<><span className="skill-tree-folder"><Folder size={14}/>{node.name}/</span><FileTree nodes={node.children}/></>:node.downloadable&&node.url?<a href={node.url} className="skill-tree-file" download><FileText size={14}/>{node.name}<Download size={12}/></a>:<span className="skill-tree-file skill-tree-file-muted"><File size={14}/>{node.name}</span>}</li>)}</ul>;}
export const dynamic="force-static";
export const dynamicParams=true;
export const revalidate=false;
export async function generateMetadata({params}:Props){const {slug}=await params;const item=await getCatalogEntry("skill",slug);return item?{title:item.title+" — Skills Roforge",description:item.description}:{title:"Skill não encontrada — Roforge"};}

export default async function SkillDetail({params}:Props){
 const {slug}=await params;
 const [item,index]=await Promise.all([getCatalogEntry("skill",slug),getCatalogIndex("skill")]);
 if(!item)notFound();
 const files=item.files??[],available=(item.availability??"available")==="available";
 const hasCompletePackage=available&&files.length>1;
 const hasReferences=(item.references?.length??0)+(item.showcaseResults?.length??0)>0;
 const example=firstCodeExample(item.content);
 const preview=item.showcaseResults?.[0];
 const reference=item.references?.find(r=>r.sourceUrl&&r.mediaType==="video")??item.references?.find(r=>r.sourceUrl);
 const authorSlug=item.author.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
 const resourceKey="catalog:skill:"+slug;
 const tabs=[
  {id:"overview",title:"Visão geral",content:<section className="skill-overview">
   <div><h2>Visão geral</h2><p>{item.description}</p>{example&&<SkillCodePreview code={example.code} language={example.language}/>}</div>
   {preview?<a className="skill-reference-preview" href={preview.sourceUrl} target="_blank" rel="noopener noreferrer"><Video size={38}/><strong>{preview.title}</strong><span>Ver demonstração <ArrowUpRight size={15}/></span></a>:reference?.sourceUrl?<a className="skill-reference-preview" href={reference.sourceUrl} target="_blank" rel="noopener noreferrer">{reference.mediaType==="video"?<Video size={38}/>:<Images size={38}/>}<strong>{reference.title}</strong><span>Referência de {reference.author} <ArrowUpRight size={15}/></span></a>:null}
  </section>},
  ...(available&&(item.installCommands?.length??0)>0?[{id:"installation",title:"Como usar",content:<CatalogInstallCommands commands={item.installCommands}/>}]:[]),
  ...(files.length?[{id:"package",title:"Arquivos",content:<section className="skill-files-section"><div className="skill-file-tree-panel"><div className="skill-file-tree-root"><FolderOpen size={15}/>{slug}/</div><FileTree nodes={makeFileTree(available?files:files.map(f=>({...f,downloadable:false,url:undefined})))}/></div></section>}]:[]),
  ...(hasReferences?[{id:"references",title:"Exemplos e referências",content:<SkillReferenceGallery references={item.references??[]} results={item.showcaseResults??[]}/>}]:[]),
  {id:"documentation",title:"Documentação",content:<section className="detail-content">{item.content?<MarkdownContent content={item.content}/>:<div className="external-reference-panel"><BookOpen size={25}/><h3>Esta referência não é reproduzida localmente.</h3><p>O conteúdo integral permanece no repositório original.</p>{item.sourceUrl&&<a href={item.sourceUrl} target="_blank" rel="noreferrer">Abrir fonte original <ArrowUpRight size={15}/></a>}</div>}</section>},
  ...(item.note?[{id:"license",title:"Licença e origem",content:<section className="skill-overview"><div><p>{item.note}</p>{item.sourceUrl&&<a href={item.sourceUrl} target="_blank" rel="noreferrer">Consultar fonte original <ArrowUpRight size={15}/></a>}</div></section>}]:[]),
  {id:"community",title:"Comunidade",content:<CatalogInteractions resourceKey={resourceKey}/>},
  {id:"relations",title:"Dependências e combinações",content:<ResourceConnections resourceKey={resourceKey} full={false}/>},
  {id:"roadmap",title:"Roadmap",content:<CommunityRoadmap resourceKey={resourceKey}/>},
  {id:"faq",title:"Perguntas frequentes",content:<CommunityFAQ resourceKey={resourceKey}/>},
  {id:"showcase",title:"Showcase",content:<CommunityShowcaseGallery resourceKey={resourceKey}/>}
 ];
 return <PublishedResourceDetail area="skill" back={{href:catalogTabHref("skills"),label:"Voltar ao catálogo",category:item.category}}
  eyebrow="Skill" title={item.title} description={item.description} origin={item.origin} resourceKey={resourceKey}
  info={[{label:"Autor",value:item.authorUrl?<a href={item.authorUrl} target="_blank" rel="noopener noreferrer">{item.author}</a>:<Link href={"/perfil/"+encodeURIComponent(authorSlug)}>{item.author}</Link>},
   {label:"Categoria",value:item.category},{label:"Formato",value:hasCompletePackage?"ZIP / Markdown":"Markdown"},{label:"Licença e origem",value:item.note}]}
  tags={item.tags.slice(0,9).map(tag=><span key={tag}>{tag}</span>)}
  availability={!available?<AvailabilityNotice availability={item.availability??"available"} resourceKey={resourceKey}/>:null}
  download={<>
   <SkillDownloadActions availability={item.availability} kind="skill" slug={slug} markdownUrl={item.downloadUrl} hasCompletePackage={hasCompletePackage}/>
   {available&&<SkillIdeInstall slug={slug} sourceUrl={item.packageUrl??item.sourceUrl}/>}
   {available&&!hasCompletePackage&&!item.downloadUrl&&item.sourceUrl&&<a className="skill-git-link" href={item.sourceUrl} target="_blank" rel="noreferrer">Abrir fonte original <ExternalLink size={15}/></a>}
  </>}
  actions={<SkillDetailActions slug={slug} title={item.title}/>}>
  <SkillDetailTabs tabs={tabs} layout="sidebar"/>
  <SkillDetailRecommendations related={relatedSkills(item,index)} resourceKey={resourceKey}/>
  {available&&item.origin==="own"&&item.files?.some(file=>file.path==="SKILL.md"&&file.downloadable&&file.size<=512000)&&<ResourceSyncPanel kind="skill" slug={slug}/>}
  <footer className="site-footer"><Link href={catalogTabHref("skills")}>Todas as Skills</Link></footer>
 </PublishedResourceDetail>;
}
