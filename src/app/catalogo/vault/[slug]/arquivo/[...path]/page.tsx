import {SiteHero} from "@/components/site-hero";
import Link from "next/link";
import Image from "next/image";
import {notFound} from "next/navigation";
import {ArrowLeft,Download,FileText,Image as ImageIcon} from "lucide-react";
import {CatalogNav} from "@/components/catalog/catalog-nav";
import {MarkdownContent} from "@/components/catalog/markdown-content";
import {getVantaFiles,readVantaFile,resolveVaultWikilinks} from "@/lib/vault-files";
import {getVaultEntry} from "@/lib/resource-catalog";
type Props={params:Promise<{slug:string;path:string[]}>};
// Render each versioned file on first request; do not enumerate paths at build time.
export const dynamic="force-static";
export const dynamicParams=true;
export const revalidate=false;
export async function generateMetadata({params}:Props){
 const {slug,path}=await params;const file=path.join("/");
 return {title:file+" — "+slug+" | Roforge"};
}
export default async function VaultFilePage({params}:Props){
 const {slug,path}=await params;const file=path.join("/");
 const vault=await getVaultEntry(slug);if(!vault||vault.availability!=="available")notFound();
 const files=await getVantaFiles(slug);
 const match=files.find(item=>item.path===file);
 if(!match)notFound();
 const buffer=match.kind==="text"?await readVantaFile(slug,file):null;
 if(match.kind==="text"&&!buffer)notFound();
 const url="/api/v3/vaults/"+slug+"/file?path="+encodeURIComponent(file);
 const markdown=file.toLocaleLowerCase().endsWith(".md");
 const text=buffer?.toString("utf8")??"";
 const rawPreview=text.length>100_000?text.slice(0,100_000)+"\n\n[Prévia limitada a 100.000 caracteres. Use Baixar arquivo para obter o conteúdo integral.]":text;
 const video=file.toLowerCase().endsWith(".mp4"),audio=file.toLowerCase().endsWith(".mp3");
 return <main className="site-shell"><div className="detail-back"><Link href={"/catalogo/vault/"+slug}><ArrowLeft size={15}/>Voltar ao Vault</Link><span>{file}</span></div><CatalogNav active="vault"/>
 <SiteHero eyebrow={<>{match.kind==="image"?<ImageIcon size={14}/>:<FileText size={14}/>} {vault.title.toLocaleUpperCase("pt-BR")+" / ARQUIVO"}</>} title={<>{path[path.length-1]}</>} description={<>{path.slice(0,-1).join(" / ")||"Raiz do Vault"}</>}><a className="button-secondary" href={url+"&download=1"}><Download size={15}/>Baixar arquivo</a></SiteHero>
 <section className="detail-content">{match.kind==="image"?<div className="asset-preview"><Image src={url} alt={file} width={1200} height={800} unoptimized style={{width:"100%",height:"auto",objectFit:"contain"}}/></div>:video?<video src={url} controls preload="metadata" style={{width:"100%"}}/>:audio?<audio src={url} controls preload="metadata" style={{width:"100%"}}/>:markdown?<MarkdownContent content={resolveVaultWikilinks(text,slug,files)}/>:match.kind==="text"?<pre className="vault-raw-text">{rawPreview}</pre>:<p>Arquivo disponível para download. O conteúdo não é executado pelo site.</p>}</section>
 <footer className="site-footer"><Link href={"/catalogo/vault/"+slug}><ArrowLeft size={14}/>Explorar Vault</Link></footer></main>;
}
