import {catalogTabHref} from "@/lib/catalog-tabs";
import {CatalogDetailMaterials} from "@/components/catalog/catalog-detail-materials";
import {PublishedResourceDetail} from "@/components/catalog/published-resource-detail";
import {AvailabilityNotice} from "@/components/catalog/wishlist-ui";
import Link from "next/link";
import Image from "next/image";
import {ModelPreview} from "@/components/catalog/model-preview";
import {notFound} from "next/navigation";
import {Download,ExternalLink,Box} from "lucide-react";
import {assetDownloadInfo} from "@/lib/asset-download-info";
import {getAssetEntry,assetCategories} from "@/lib/resource-catalog";
type Props={params:Promise<{category:string;slug:string}>};
export const dynamic="force-static";
export const dynamicParams=true;
export const revalidate=false;
export async function generateMetadata({params}:Props){const {slug}=await params;const item=await getAssetEntry(slug);return {title:item?item.title+" — Assets Roforge":"Asset não encontrado"};}
export default async function AssetDetail({params}:Props){
 const {category,slug}=await params;const item=await getAssetEntry(slug);if(!item||!assetCategories.some(entry=>entry.slug===category)||!item.categories.some(name=>name===category))notFound();
 const key="catalog:asset:"+slug;
 return <PublishedResourceDetail area="assets" back={{href:catalogTabHref("assets"),label:"Voltar aos Assets",category:category.toUpperCase()}}
  eyebrow="Asset" title={item.title} description={item.description} origin={item.origin} resourceKey={key}
  info={[{label:"Autor",value:item.authorUrl?<a href={item.authorUrl} target="_blank" rel="noopener noreferrer">{item.author}</a>:item.author},{label:"Formato",value:item.format},{label:"Licença",value:item.license}]}
  tags={item.categories.map(entry=><span key={entry}>{entry.toUpperCase()}</span>)}
  availability={item.availability!=="available"?<AvailabilityNotice availability={item.availability} resourceKey={key}/>:null}
  download={<div className="resource-actions">{item.remote?.provider==="roblox-store"&&<p>Referência externa do Creator Store. Consulte as permissões no Studio.</p>}<a className="button-secondary" href={item.sourceUrl} target="_blank" rel="noopener noreferrer">{item.previewKind==="none"?"Visualizar no site do autor":"Ver fonte"} <ExternalLink size={15}/></a>{item.availability==="available"&&item.remote?.provider==="kim"?item.remote.downloads.map((part,index)=><a className="button-secondary" key={part.url} href={"/api/v3.5/assets/"+slug+"/download?part="+(index+1)}>Baixar {part.format.toUpperCase()} <Download size={15}/></a>):item.availability==="available"&&item.downloadParts?.length?item.downloadParts.map((part,index)=><a className="button-secondary" key={part.url} href={"/api/v3.5/assets/"+slug+"/download?part="+(index+1)} download>{part.label} <Download size={15}/></a>):item.availability==="available"&&(item.downloadUrl||item.remote?.provider==="sketchfab"||item.remote?.provider==="kim"||item.remote?.provider==="skyrally"||item.remote?.provider==="open-library"||item.remote?.provider==="member" || item.remote?.provider==="ambientcg")?<a className="button-secondary" href={"/api/v3.5/assets/"+slug+"/download"} download>Baixar arquivo <Download size={15}/></a>:null}</div>}>
  <CatalogDetailMaterials resourceKey={key} namespace="v3.5" materialsTitle="Arquivo e licença">
   <section className="resource-section">{item.socialLinks?.length?<><h2>Redes e referências do autor</h2><div className="resource-actions">{item.socialLinks.map(social=><a key={social.url} className="button-secondary" href={social.url} target="_blank" rel="noopener noreferrer">{social.label} <ExternalLink size={15}/></a>)}</div></>:null}<h2>Pré-visualização</h2><div className="asset-preview">{item.previewUrl&&item.previewKind==="image"?<Image src={item.previewUrl} alt={item.title} width={960} height={540} unoptimized style={{width:"100%",height:"auto",objectFit:"contain"}}/>:item.remotePreviewUrl?<Image src={item.remotePreviewUrl} alt={item.title} width={480} height={480} unoptimized style={{width:"100%",maxWidth:480,height:"auto"}}/>:item.previewUrl&&item.previewKind==="video"?<video controls preload="metadata" src={item.previewUrl}/>:item.previewUrl&&item.previewKind==="audio"?<audio controls preload="none" src={item.previewUrl}/>:item.previewUrl&&item.previewKind==="model"?<ModelPreview src={item.previewUrl} title={item.title}/>:<div className="asset-preview-fallback"><Box size={36}/><p>{"Pré-visualização local não disponível. Se houver download habilitado, baixe o arquivo original; caso contrário consulte a fonte."}</p></div>}</div>{item.remote&&<details><summary>Opções para LLM e download original</summary><pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{JSON.stringify(assetDownloadInfo(item),null,2)}</pre></details>}</section>
   <p><Link href={"/perfil/"+encodeURIComponent(item.author)}>Perfil de {item.author}</Link></p>
  </CatalogDetailMaterials>
  <footer className="site-footer"><Link href={catalogTabHref("assets")}>Todos os Assets</Link></footer>
 </PublishedResourceDetail>;
}
